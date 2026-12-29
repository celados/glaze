import type { JSX } from '@solidjs/web'
import type { ChartGradient } from '@tanstack/charts'
import type { ScaleLinear, ScaleTime } from 'd3-scale'

// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/cartesian-chart.tsx at 9bdabac.
// Shared shell for LineChart / AreaChart: table -> series -> one native definition -> <Chart> with the native `motion()` entrance.
// The migration read its table from config-carrier children; a Glaze chart builds it from data props (charts/table.ts).
// The component body runs once: what React recomputed per render is a memo here, and its "assigned every render" refs are reads of the
// latest memo values inside the callbacks the draw calls.
import { isServer } from '@solidjs/web'
import { motion } from '@tanstack/charts/motion'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	isHydrating,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type { ChartPoint } from '../../primitives/chart'
import type { AnyMark, AnyPoint } from '../erased-types'
import type { StyleInput } from '../style'
import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type { ChartPhase, ChartSelection, ChartStatus } from '../types'
import type {
	ChartLineConfig,
	ReferenceAreaConfig,
	TooltipData,
} from './context-types'
import type { CartesianInput } from './definition'
import type { DragGeom } from './drag-select'
import type { GuideLayer } from './guide-options'
import type { guidePaintResource } from './guide-resources'
import type { CartesianSpec } from './input'
import type { PlotSnapshot } from './plot-size'
import type { Row } from './series'

import { clearAttribute, writeAttribute } from '../../motion/chart/host-write'
import { useHoverHostSync } from '../../motion/chart/hover-host'
import { HoverOverlay, overlayPlotOf } from '../../motion/chart/hover-overlay'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { armReveal, createReadyGate } from '../entrance/reveal-arm'
import { erase } from '../erased-types'
import { shortDateFmt } from '../format'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { LoadingLabel } from '../loading-label'
import { propsFor } from '../table'
import {
	DEFAULT_ANIMATION_MS,
	DEFAULT_MARGIN,
	parseAspectRatio,
} from '../theme'
import { BklitTooltipBody, bklitTooltipOptions } from '../tooltip/tooltip-body'
import { BackgroundResources } from './background-resources'
import { HighlightBandClip } from './band-clip'
import { createFocusRow } from './chart-context-focus'
import {
	primaryYScale,
	referenceAreasOf,
	selectionOf,
	timeScale,
	tooltipDataOf,
	yScalesOf,
} from './context-bridge'
import {
	buildCartesianDefinition,
	gridAttrsOf,
	hasHighlight,
} from './definition'
import { useDragSelect } from './drag-select'
import { installMarkers, markerListsFor } from './features'
import { createOverlayStore, useOverlayStore } from './focus-layer'
import { bandsForFocus } from './guide-band-interaction'
import { GuideBandTable } from './guide-band-table'
import { GuidePaintHost } from './guide-paint-host'
import {
	cartesianHostStyle,
	cartesianStaticCss,
	writeSizeVars,
} from './host-style'
import { loadingHostAttrs, loadingHostStyle } from './loading'
import { createSkeletonData } from './loading-data'
import {
	createLoadingPhase,
	createRevealedFromConcealed,
	loadingFlags,
	loadingWipe,
	yDomainsTween,
} from './loading-phase'
import { LoadingSweepOverlays } from './loading-sweep-overlays'
import { createPlotStore } from './plot-size'
import { ReferenceAreaResources } from './reference-area-resources'
import { resolveSeries, toDate } from './series'
import { createBrush } from './use-brush'
import { createDataUpdateStep } from './use-data-update-step'

/** Reactive chart state passed to `CartesianShell`'s `overlay` render function. */
export interface CartesianChartState {
	/** The rows currently plotted (skeleton rows while loading). */
	readonly data: () => readonly Row[]
	/** Host container width in px. */
	readonly width: () => number
	/** Host container height in px. */
	readonly height: () => number
	/** Inner plot area width in px. */
	readonly innerWidth: () => number
	/** Inner plot area height in px. */
	readonly innerHeight: () => number
	/** Resolved margins around the plot area in px. */
	readonly margin: () => ChartMargin
	/** Maps a `Date` to an x pixel inside the plot area. */
	readonly xScale: () => ScaleTime<number, number>
	/** Primary (`"left"`) y scale mapping data values to plot y pixels. */
	readonly yScale: () => ScaleLinear<number, number>
	/** Y scale for every axis, keyed by `yAxisId`. */
	readonly yScales: () => Readonly<Record<string, ScaleLinear<number, number>>>
	/** Resolved `[min, max]` target y domain per `yAxisId`. */
	readonly yDomainTargetByAxis: () => Readonly<
		Record<string, readonly [number, number]>
	>
	/** Registered series configurations. */
	readonly lines: () => readonly ChartLineConfig[]
	/** Registered `ReferenceArea` bands. */
	readonly referenceAreas: () => readonly ReferenceAreaConfig[]
	/** Reads the x `Date` from a data row. */
	readonly xAccessor: (row: Row) => Date
	/** Formatted x labels, one per row. */
	readonly dateLabels: () => readonly string[]
	/** Visible x range when brush-zoomed. */
	readonly xDomain: () => readonly [Date, Date] | undefined
	/** Full dataset slot count while brush-zoomed. */
	readonly xDomainSlotCount: () => number | undefined
	/** Entrance animation duration in ms. */
	readonly animationDuration: () => number
	/** `true` once the entrance animation has finished and the chart accepts input. */
	readonly isLoaded: () => boolean
	/** Current lifecycle phase (`"loading"`, `"revealing"`, `"ready"`, ...). */
	readonly phase: () => ChartPhase
	/** Current chart status (`"loading"` or `"ready"`). */
	readonly status: () => ChartStatus
	/** Focused/hovered row index, or `null` when idle. */
	readonly focusedIndex: () => number | null
	/** Focused row, index, plot `x` and per-series `yPositions`, or `null`. */
	readonly tooltipData: () => TooltipData | null
	/** Active main-plot drag selection (`startX`, `endX`, `startIndex`, `endIndex`), or `null`. */
	readonly selection: () => ChartSelection | null
	/** Clears the active drag selection. */
	readonly clearSelection: () => void
	/** Programmatically moves native focus to data row `index`, or clears focus for `null`. */
	readonly focusRow: (index: number | null) => void
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

/** Props of the `CartesianShell` kit shell. */
export interface CartesianShellProps {
	readonly data: readonly Row[]
	/** Role -> props, in paint order (charts/table.ts `tableOf`). */
	readonly table: ChildTable
	readonly xDataKey?: string
	readonly animationDuration?: number
	readonly margin?: Partial<ChartMargin>
	readonly aspectRatio?: string | number
	readonly class?: string
	readonly style?: StyleInput
	readonly xDomain?: [Date, Date]
	readonly ariaLabel?: string
	readonly ariaDescription?: string
	readonly onFocusChange?: (row: Row | null) => void
	readonly extra?: Partial<
		Pick<
			CartesianInput,
			'extraMarks' | 'extraXValues' | 'extraYValues' | 'extraGradients'
		>
	>
	readonly defaultAriaLabel: string
	/** `"loading"`: series pulse instead of drawing, the grid takes its loading look, the host is inert (bklit chart phase "loading"). */
	readonly status?: ChartStatus
	/** Centered shimmer label while loading. */
	readonly loadingLabel?: string
	/** Animate the y domain on the loading -> ready transition. Default: true. */
	readonly yDomainTween?: boolean
	/** Full dataset length while brush-zoomed: the slot count behind `columnWidth`. */
	readonly xDomainSlotCount?: number
	/** Series index a legend hovers (dims the others), or null. */
	readonly legendHover?: number | null
	/** Custom overlay rendered inside the chart host with live accessors for scales, selection and focus.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: CartesianChartState) => JSX.Element
}

const NONE: never[] = []
const WIPE_IN_ATTR = 'data-gc-wipe-in'
const FILL_HEIGHT_STYLE = { height: '100%' }
const ZERO_BOX = { innerWidth: 0, innerHeight: 0, xSpan: false }

const plotBoxOf = (snapshot: PlotSnapshot | null) =>
	snapshot
		? {
				innerWidth: snapshot.size.innerWidth,
				innerHeight: Math.max(0, snapshot.size.innerHeight),
				xSpan:
					snapshot.built.domains.x[1].getTime() >
					snapshot.built.domains.x[0].getTime(),
			}
		: ZERO_BOX

// The definition's `chart({ width, height })` runs inside TanStack's draw and builds everything that depends on the size, so no measure or size state sits
// before the first draw. bklit waits on ParentSize first (line-chart.tsx:265, area-chart.tsx:234: ResizeObserver -> rAF); the migrated chart does not.
export function CartesianShell(props: CartesianShellProps) {
	const animationDuration = () =>
		props.animationDuration ?? DEFAULT_ANIMATION_MS
	const status = () => props.status ?? 'ready'
	const xDataKey = () => props.xDataKey ?? 'date'
	let host: HTMLDivElement | undefined
	let sheet: HTMLStyleElement | undefined
	let updateGuidePaint: ReturnType<typeof guidePaintResource> | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	// Whether a build's y domains moved enough to tween (latched by the draw, cleared by the phase that reads it).
	const yTween = { current: false }
	const table = () => props.table
	// The phase machine reads the sweep flag only when an exit starts, after the series exist.
	let series: () => ReturnType<typeof resolveSeries> = () => []
	const sweep = {
		get current() {
			return untrack(series).some((s) => s.loading?.style === 'sweep')
		},
	}
	const { phase, onAnimationEvent } = createLoadingPhase(status, {
		sweep,
		yTween,
		yDomainTween: () => props.yDomainTween !== false,
		animationDuration,
		host: () => host,
	})
	// chartLoading drives the loading chrome (pulse, shimmer, label); swap / tween / concealing hold the series concealed.
	// A memo per flag, as React's booleans: a phase change that keeps `chartLoading` (swap -> tween) must not re-resolve the series, or the data-update step resets.
	const flagsMemo = createMemo(() => loadingFlags(phase()))
	const chartLoading = createMemo(() => flagsMemo().chartLoading)
	series = createMemo(() => resolveSeries(table(), chartLoading()))
	const fillHeight = () => props.style?.aspectRatio === 'unset'
	// Focus lives on the host, not in Solid state or a regenerated <style> (see motion/chart/hover-host.ts).
	const {
		geom: hostGeom,
		sync: syncHost,
		drag: dragHost,
		press: pressHost,
	} = useHoverHostSync(hostRef)
	// The hover indicator (crosshair, dots, date pill) is an element we own, appended to the host and moved imperatively (hover-overlay.ts).
	const overlay = new HoverOverlay()
	// External overlay stores: zero Solid reactivity unless `props.overlay` is mounted.
	const dragStore = createOverlayStore<{
		readonly startX: number
		readonly endX: number
	} | null>(null, (a, b) => a?.startX === b?.startX && a?.endX === b?.endX)
	const focusedStore = createOverlayStore<number | null>(null)
	// Latest plot geometry for the drag listeners (assigned by each draw).
	const dragGeom: { current: DragGeom } = {
		current: { left: 0, top: 0, innerWidth: 0, innerHeight: 0 },
	}
	const uid = `c${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
	})

	// The table and what is read from it: marker lists, series, loop-pulse callback, row times (migration cartesian-hooks.tsx useSeriesTable).
	const hasMarkers = createMemo(
		() => table().has('chartMarkers') || table().has('markerGroup'),
	)
	createEffect(hasMarkers, (enabled) => {
		const el = host
		// Latest marker items for the delegated click handler (marker-springs.ts); no listener rebuild when the items change.
		return enabled && el
			? installMarkers(el, () => (hasMarkers() ? markerListsFor(table()) : []))
			: undefined
	})
	// Loop-pulse cycles end as CSS iteration events bubbling to the host; only the animation name is read (bklit line.tsx onLoadingPulseCycleComplete).
	const onPulseIteration = (event: { animationName: string }): void => {
		if (event.animationName === 'gc-loading-pulse') {
			propsFor<{ onLoadingPulseCycleComplete?: () => void }>(table(), 'line')
				.find((l) => l.onLoadingPulseCycleComplete)
				?.onLoadingPulseCycleComplete?.()
		}
	}

	const data = createSkeletonData(
		() => flagsMemo().skeletonRows,
		() => props.data,
		series,
	)
	const rowIndex = createMemo(
		() => new Map(data().map((row, i) => [row, i] as const)),
	)
	const plot = createPlotStore()
	// The inner plot size of the latest draw, for the overlays that size themselves to it (the sweep silhouettes). The first draw runs while the Chart renders (a prerender
	// inside its memo), so the write is the draw's own, not a component's. The server never writes: its one draw is read from the plot store by the overlays, which
	// render after the Chart.
	const [drawnBox, setPlotBox] = createSignal(ZERO_BOX, {
		ownedWrite: true,
		equals: (a, b) =>
			a.innerWidth === b.innerWidth &&
			a.innerHeight === b.innerHeight &&
			a.xSpan === b.xSpan,
	})
	const plotBox = isServer ? () => plotBoxOf(plot.get()) : drawnBox
	const { brushProps, brush, brushCollapsed, shownRange } = createBrush({
		table,
		data,
		xDataKey,
		plot: plot.get,
	})
	const loadingGrid = createMemo(() =>
		flagsMemo().chartLoading
			? propsFor<{ shimmer?: boolean; shimmerSpeed?: number }>(
					table(),
					'grid',
				)[0]
			: undefined,
	)
	const {
		clear: clearSelection,
		interaction: dragInteraction,
		onRender: onDragRender,
	} = useDragSelect(
		hostRef,
		dragGeom,
		{ drag: dragHost, press: pressHost },
		(edges) => {
			dragStore.set(edges)
		},
	)
	// Keyboard-held focus survives a pointer pass (keyboard-hold.ts).
	const holdFocus = useKeyboardFocusHold(hostRef, () => dragInteraction.current)
	const onFocusChange = (point: ChartPoint | null): void => {
		holdFocus(erase(point))
		const time = point ? toDate(point.xValue).getTime() : null
		// SAFETY: every datum of this chart is a Row of its data prop.
		const row = point ? (point.datum as Row) : undefined
		syncHost(time)
		overlay.focus(time, row ?? null)
		props.onFocusChange?.(row ?? null)
		// A decimated chart's datumIndex counts the drawn rows; the public focus indexes `data`.
		focusedStore.set(row ? (untrack(rowIndex).get(row) ?? null) : null)
	}
	const onAnimationIteration = (event: {
		animationName: string
		timeStamp: number
	}): void => {
		onAnimationEvent(event)
		onPulseIteration(event)
	}
	const gate = createReadyGate(() => host, animationDuration)
	createRevealedFromConcealed(phase, gate.arm)
	// First-mount entrance (status "ready"): the wipe groups play the CSS `gc-wipe-*` keyframes from the first draw (chart.css); a later loading -> ready reveal is the native `wipe-` tween.
	const wipeIn = untrack(
		() => status() !== 'loading' && animationDuration() > 0,
	)
	createEffect(phase, (current) => {
		if (current !== 'ready') clearAttribute(host, WIPE_IN_ATTR)
	})
	const onWipeEnd = (event: { animationName: string }): void => {
		if (event.animationName === 'gc-wipe-o') clearAttribute(host, WIPE_IN_ATTR)
	}
	const resolvedMargin = createMemo<ChartMargin>(
		() => ({ ...DEFAULT_MARGIN, ...props.margin }),
		{
			equals: (a, b) =>
				a.top === b.top &&
				a.right === b.right &&
				a.bottom === b.bottom &&
				a.left === b.left,
		},
	)
	const wipe = createMemo(() => {
		const { p, ms, conceal } = loadingWipe(phase(), 1, animationDuration())
		const left = resolvedMargin().left
		// The conceal window runs past the plot by the left margin its fixed clip carries (wipe.ts), so the last data is gone at the end; it depends on the plot, so the draw resolves it.
		return {
			ms,
			progress: (size: { readonly innerWidth: number }): number =>
				conceal ? 2 + left / Math.max(1, size.innerWidth) : p,
		}
	})
	const update = createDataUpdateStep(() => ({
		data: data(),
		deps: [
			xDataKey(),
			table(),
			series(),
			resolvedMargin(),
			animationDuration(),
			props.extra,
			brush(),
		],
		xWindow: props.xDomain,
	}))

	const hasBrush = () => brushProps() !== undefined
	// The brush extent the host vars carry: the shown range, which moves with a gesture without a draw.
	const brushVars = createMemo(
		() =>
			brush()
				? {
						shownStart: shownRange().start.getTime(),
						shownEnd: shownRange().end.getTime(),
						blurPx: brushProps()?.blurPx,
					}
				: undefined,
		{
			equals: (a, b) =>
				a?.shownStart === b?.shownStart &&
				a?.shownEnd === b?.shownEnd &&
				a?.blurPx === b?.blurPx,
		},
	)
	// What a draw hands back to the host: static css, host vars and the lazy geometry hover and drag read.
	const writeHost = (snapshot: PlotSnapshot): void => {
		if (!host || !sheet) return
		const css = cartesianStaticCss(
			uid,
			snapshot.built,
			untrack(hasBrush),
			untrack(series),
		)
		if (sheet.textContent !== css) sheet.textContent = css
		writeSizeVars(host, snapshot, untrack(resolvedMargin), untrack(brushVars))
	}
	const onBuilt = (snapshot: PlotSnapshot): void => {
		const { built, size } = snapshot
		const margin = untrack(resolvedMargin)
		plot.set(snapshot)
		updateGuidePaint?.(built.guideResources)
		if (!isServer) setPlotBox(plotBoxOf(snapshot))
		overlay.update(built.overlay, overlayPlotOf(snapshot), margin)
		if (yDomainsTween(built.domains.y, built.targetY)) yTween.current = true
		const xStart = built.domains.x[0].getTime()
		hostGeom.current = {
			times: built.hover.times,
			left: margin.left,
			xStart,
			xSpan: built.domains.x[1].getTime() - xStart,
			innerWidth: size.innerWidth,
			signs: built.hover.plSigns,
			hasBand:
				built.hover.highlights.length > 0 || built.hover.segmentLeft !== null,
			pillTicks: built.pillTicks.active ? built.pillTicks.times : undefined,
		}
		dragGeom.current = {
			left: margin.left,
			top: margin.top,
			innerWidth: size.innerWidth,
			innerHeight: Math.max(0, size.innerHeight),
		}
		writeHost(snapshot)
	}
	onSettled(() => {
		// The first draw can run before the host refs attach: write once they exist.
		host?.append(overlay.root)
		const snapshot = plot.get()
		if (snapshot) writeHost(snapshot)
		return () => overlay.root.remove()
	})
	// A margin or brush change moves the host vars and css without a draw.
	createEffect(
		() => [resolvedMargin(), brushVars(), hasBrush()] as const,
		() => {
			const snapshot = plot.get()
			if (snapshot) writeHost(snapshot)
		},
	)
	// Legend hover -> host: `data-gc-legend` (series index) dims the other series in CSS, so a legend hover never touches the definition.
	createEffect(
		() => props.legendHover ?? null,
		(index) => {
			if (!host) return
			if (index === null) clearAttribute(host, 'data-gc-legend')
			else writeAttribute(host, 'data-gc-legend', String(index))
		},
	)

	const spec = createMemo<CartesianSpec>(() => ({
		updateStep: update.sequence().step,
		yDomainFrom: update.sequence().from,
		data: data(),
		xKey: xDataKey(),
		table: table(),
		series: series(),
		margin: resolvedMargin(),
		xDomain: props.xDomain,
		uid,
		chartLoading: flagsMemo().gridLoading,
		animationDuration: animationDuration(),
		extraMarks: props.extra?.extraMarks ?? (NONE as readonly AnyMark[]),
		extraXValues: props.extra?.extraXValues ?? (NONE as readonly Date[]),
		extraYValues: props.extra?.extraYValues ?? (NONE as readonly number[]),
		extraGradients:
			props.extra?.extraGradients ?? (NONE as readonly ChartGradient[]),
		renderTooltipEnabled: true,
		brush: brush(),
		wipe: wipe(),
	}))
	let settleDraw: (() => void) | undefined
	const definition = createMemo(() => {
		const sequence = update.sequence()
		return buildCartesianDefinition(spec(), (snapshot) => {
			settleDraw = () => update.settle(sequence, snapshot.built)
			onBuilt(snapshot)
		})
	})
	// `initial: "always"` replays the entrance on hydrated (server-rendered) SVG too.
	const renderer = createMemo(() =>
		motion(
			erase({
				initial: 'always',
				transition: { type: 'tween', duration: animationDuration() },
			}),
		),
	)
	const tooltipOptions = createMemo(() =>
		bklitTooltipOptions(
			propsFor<Parameters<typeof bklitTooltipOptions>[0] & object>(
				table(),
				'tooltip',
			)[0],
			data(),
			{
				order: series().map((s) => s.dataKey),
				bands: bandsForFocus(propsFor<GuideLayer>(table(), 'guide')),
				colors: Object.fromEntries(series().map((s) => [s.dataKey, s.stroke])),
			},
		),
	)
	// Reported after each draw: the data-update step ends its snap / glide from the domains the draw built.
	const onRender = (context: Parameters<typeof onDragRender>[0]): void => {
		onDragRender(context)
		settleDraw?.()
	}
	armReveal(() => host, gate.arm)

	const hostStyle = () =>
		cartesianHostStyle({
			animationDuration: animationDuration(),
			margin: resolvedMargin(),
			clipped: props.xDomain !== undefined,
			style:
				phase() === 'ready'
					? props.style
					: loadingHostStyle(props.style, loadingGrid()),
		})
	// Glaze's chart tokens on the host (stylex/chart); the scoped CSS and the definitions read them.
	const look = chartLook()
	const loadingAttrs = () =>
		flagsMemo().chartLoading ? loadingHostAttrs(loadingGrid()) : undefined

	const xAccessor = (row: Row): Date => toDate(row[untrack(xDataKey)])
	const focusRow = createFocusRow(
		() => host,
		() => dragInteraction.current,
		(index) => {
			const snap = plot.get()
			const row = untrack(data)[index]
			if (!snap || !row) return null
			const m = untrack(resolvedMargin)
			const x = timeScale(
				snap.built.domains.x,
				snap.size.innerWidth,
			)(xAccessor(row))
			return {
				x: m.left + x,
				y: m.top + Math.max(0, snap.size.innerHeight) / 2,
			}
		},
	)
	const createChartState = (): CartesianChartState => {
		const snapshot = useOverlayStore(plot)
		const focusedIndex = useOverlayStore(focusedStore)
		const dragEdges = useOverlayStore(dragStore)
		const width = () => snapshot()?.size.width ?? 0
		const height = () => snapshot()?.size.height ?? 0
		const innerWidth = () => snapshot()?.size.innerWidth ?? 0
		const innerHeight = () => Math.max(0, snapshot()?.size.innerHeight ?? 0)
		const xScale = createMemo(() => {
			const snap = snapshot()
			const domain: readonly [Date, Date] = snap?.built.domains.x ?? [
				new Date(0),
				new Date(1),
			]
			return timeScale(domain, innerWidth())
		})
		const yScales = createMemo(() => {
			const snap = snapshot()
			return yScalesOf(snap?.built.domains.y ?? {}, innerHeight())
		})
		const yScale = createMemo(() => primaryYScale(yScales(), innerHeight()))
		const lines = createMemo<ChartLineConfig[]>(() =>
			series().map((s) => ({
				dataKey: s.dataKey,
				stroke: s.stroke,
				strokeWidth: s.strokeWidth,
				yAxisId: s.yAxisId,
			})),
		)
		const referenceAreas = createMemo(() => referenceAreasOf(table()))
		const dateLabels = createMemo(() =>
			data().map((row) => shortDateFmt.format(xAccessor(row))),
		)
		const tooltipData = createMemo(() =>
			tooltipDataOf({
				index: focusedIndex(),
				data: data(),
				lines: lines(),
				xScale: xScale(),
				yScales: yScales(),
				yScale: yScale(),
				xAccessor,
			}),
		)
		const selection = createMemo(() =>
			selectionOf(dragEdges(), data(), xScale(), xAccessor),
		)
		return {
			data,
			width,
			height,
			innerWidth,
			innerHeight,
			margin: resolvedMargin,
			xScale,
			yScale,
			yScales,
			yDomainTargetByAxis: () => snapshot()?.built.targetY ?? {},
			lines,
			referenceAreas,
			xAccessor,
			dateLabels,
			xDomain: () => props.xDomain,
			xDomainSlotCount: () => props.xDomainSlotCount,
			animationDuration,
			isLoaded: gate.ready,
			phase: () =>
				flagsMemo().chartLoading
					? 'loading'
					: gate.ready()
						? 'ready'
						: 'revealing',
			status,
			focusedIndex,
			tooltipData,
			selection,
			clearSelection,
			focusRow,
			host: () => host,
		}
	}

	const hasGuideMotion = () =>
		animationDuration() > 0 && propsFor(table(), 'guide').length > 0

	return (
		<div
			ref={(el) => {
				host = el
			}}
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-kit={uid}
			data-gc-guide-motion={hasGuideMotion() ? '' : undefined}
			data-gc-hydrating={hydrating() ? '' : undefined}
			onAnimationStart={onAnimationEvent}
			onAnimationEnd={onWipeEnd}
			data-gc-wipe-in={wipeIn ? '' : undefined}
			onAnimationIteration={onAnimationIteration}
			{...gridAttrsOf(table(), flagsMemo().gridLoading)}
			data-gc-clip={props.xDomain === undefined ? undefined : ''}
			data-gc-status={loadingAttrs()?.['data-gc-status']}
			data-gc-loading-shimmer={loadingAttrs()?.['data-gc-loading-shimmer']}
			data-gc-evt={hasMarkers() ? '' : undefined}
			data-gc-brushreset={brush() && brushCollapsed() ? '' : undefined}
			style={hostStyle()}
		>
			<BackgroundResources table={table()} uid={uid} />
			<ReferenceAreaResources
				table={table()}
				uid={uid}
				margin={resolvedMargin()}
			/>
			<Show when={hasHighlight(table(), series())}>
				<HighlightBandClip id={`${uid}-hlband`} />
			</Show>
			<style
				ref={(el) => {
					sheet = el
				}}
			/>
			<Chart
				definition={erase(definition())}
				idPrefix={uid}
				renderer={renderer()}
				aspectRatio={
					fillHeight()
						? undefined
						: parseAspectRatio(props.aspectRatio ?? '2 / 1')
				}
				style={fillHeight() ? FILL_HEIGHT_STYLE : undefined}
				ariaLabel={
					props.ariaLabel ??
					(brush()
						? 'Range selector (drag to select a range)'
						: props.defaultAriaLabel)
				}
				ariaDescription={props.ariaDescription}
				// The brush strip is pointer-only (TanStack's brush keyboard needs discrete values, which would snap the pointer range).
				tabIndex={brush() ? -1 : undefined}
				onFocusChange={onFocusChange as (point: AnyPoint | null) => void}
				onRender={erase(onRender)}
				renderTooltipBody={(context) => (
					<BklitTooltipBody
						points={context.points as readonly AnyPoint[]}
						options={tooltipOptions()}
					/>
				)}
			/>
			<GuidePaintHost
				initial={plot.get()?.built.guideResources}
				bind={(update) => {
					updateGuidePaint = update
				}}
			/>
			<GuideBandTable table={table()} data={data()} xKey={xDataKey()} />
			<Show when={flagsMemo().chartLoading}>
				<LoadingSweepOverlays
					series={series()}
					exiting={phase() === 'exiting'}
					margin={resolvedMargin()}
					size={plotBox()}
				/>
			</Show>
			<Show
				when={
					!(
						phase() === 'ready' ||
						phase() === 'concealing' ||
						phase() === 'tweenLoading'
					)
				}
			>
				<LoadingLabel
					text={props.loadingLabel ?? ''}
					exiting={phase() !== 'loading'}
				/>
			</Show>
			<Show when={brush()}>
				<BrushPanes
					fade={brushProps()?.fadeOuterEdges !== false}
					size={plotBox()}
				/>
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}

/** bklit ChartBrushTrackOverlay: the strip outside the selection is blurred, faded out toward the outer ends. Static (not hover). Mounts with the size the draw published. */
function BrushPanes(props: {
	readonly fade: boolean
	readonly size: { readonly innerWidth: number; readonly xSpan: boolean }
}) {
	return (
		<Show when={props.size.innerWidth > 0 && props.size.xSpan}>
			<div
				aria-hidden="true"
				class="gc-brush-pane"
				data-edge="left"
				data-fade={props.fade ? '' : undefined}
			/>
			<div
				aria-hidden="true"
				class="gc-brush-pane"
				data-edge="right"
				data-fade={props.fade ? '' : undefined}
			/>
		</Show>
	)
}
