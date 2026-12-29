// Ported from bklit-tanstack-charts (MIT) migrated/charts/composed/mounted.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'
import type { ScaleLinear, ScaleTime } from 'd3-scale'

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
import type { ChartLineConfig, TooltipData } from '../cartesian/context-types'
import type { DragGeom } from '../cartesian/drag-select'
import type { GuideLayer } from '../cartesian/guide-options'
import type { guidePaintResource } from '../cartesian/guide-resources'
import type { PlotSnapshot } from '../cartesian/plot-size'
import type { Row } from '../cartesian/series'
import type { AnyPoint } from '../erased-types'
import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type { SeriesBarSpec } from './bars'
import type { SeriesBarProps } from './series-bar'
import type { ComposedChartProps } from './types'

import {
	clearAttribute,
	writeAttribute,
	writePresence,
} from '../../motion/chart/host-write'
import { useHoverHostSync } from '../../motion/chart/hover-host'
import { HoverOverlay, overlayPlotOf } from '../../motion/chart/hover-overlay'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { HighlightBandClip } from '../cartesian/band-clip'
import { createFocusRow } from '../cartesian/chart-context-focus'
import {
	primaryYScale,
	timeScale,
	tooltipDataOf,
	yScalesOf,
} from '../cartesian/context-bridge'
import { syncPillHost } from '../cartesian/date-pill'
import { gridAttrsOf, hasHighlight } from '../cartesian/definition'
import { useDragSelect } from '../cartesian/drag-select'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { bandsForFocus } from '../cartesian/guide-band-interaction'
import { GuideBandTable } from '../cartesian/guide-band-table'
import { GuidePaintHost } from '../cartesian/guide-paint-host'
import { createPlotStore } from '../cartesian/plot-size'
import { resolveSeries } from '../cartesian/series'
import { armReveal, createReadyGate } from '../entrance/reveal-arm'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { cssOf } from '../style'
import { propsFor } from '../table'
import {
	bklitSurfaceStyle,
	DEFAULT_ANIMATION_MS,
	DEFAULT_LINE_STROKE,
	DEFAULT_MARGIN,
	parseAspectRatio,
} from '../theme'
import { BklitTooltipBody, bklitTooltipOptions } from '../tooltip/tooltip-body'
import { dateValue } from './narrow'
import { composedStaticCss } from './static-css'
import { createComposedBuild } from './use-composed-build'

const DEFAULT_BAR_GAP = 4

/** First non-empty colour, like `a || b || c` on optional strings. */
const firstColor = (
	...colors: readonly (string | undefined)[]
): string | undefined => colors.find((c) => c !== undefined && c !== '')

/** Reactive chart state passed to `ComposedShell`'s `overlay` render function. */
export interface ComposedChartState {
	/** The rows currently plotted. */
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
	/** Registered line/area series configurations. */
	readonly lines: () => readonly ChartLineConfig[]
	/** `dataKey`s of the `SeriesBar` series, in order. */
	readonly barDataKeys: () => readonly string[]
	/** Whether the bar series are stacked. */
	readonly stacked: () => boolean
	/** Reads the x `Date` from a data row. */
	readonly xAccessor: (row: Row) => Date
	/** Focused/hovered row index, or `null`. */
	readonly focusedIndex: () => number | null
	/** Focused row, index, plot `x` and per-series `yPositions`, or `null`. */
	readonly tooltipData: () => TooltipData | null
	/** Programmatically focuses data row `index`, or clears focus for `null`. */
	readonly focusRow: (index: number | null) => void
	/** `true` once the entrance animation has finished. */
	readonly isLoaded: () => boolean
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface ComposedShellProps extends ComposedChartProps {
	readonly table: ChildTable
	readonly order: readonly string[]
	/** Custom overlay rendered inside the chart host with live accessors for scales and focus state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: ComposedChartState) => JSX.Element
}

export function ComposedShell(props: ComposedShellProps) {
	onSettled(() => {
		props.onPhaseChange?.('ready')
	})

	const xDataKey = () => props.xDataKey ?? 'date'
	const aspectRatio = () => props.aspectRatio ?? '2 / 1'
	const barGap = () => props.barGap ?? DEFAULT_BAR_GAP
	const stacked = () => props.stacked ?? false
	const stackGap = () => props.stackGap ?? 0
	const revealSignature = () => props.revealSignature ?? ''
	const duration = () =>
		props.enterTransition?.duration === undefined
			? (props.animationDuration ?? DEFAULT_ANIMATION_MS)
			: props.enterTransition.duration * 1000

	const uid = `c${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
	})

	let host: HTMLDivElement | undefined
	let updateGuidePaint: ReturnType<typeof guidePaintResource> | undefined
	let sheet: HTMLStyleElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}

	const plot = createPlotStore()
	const focusedStore = createOverlayStore<number | null>(null)

	// A rect enters natively only into a painted scene: paint once with zero-height bar seeds, then flip `entered` so the keyed
	// bars UPDATE (grow, staggered by the mark `motion`).
	const [enteredSig, setEnteredSig] = createSignal<string | null>(null)
	const entered = createMemo(() => enteredSig() === revealSignature())
	// Read by the bar mark `motion` while the renderer reconciles the entered render;
	// cleared in a microtask after the flush so later updates (hover, resize) are not staggered.
	const growing: { current: number | null } = { current: null }
	createEffect(entered, (isEntered) => {
		if (!isEntered) return undefined
		let cancelled = false
		queueMicrotask(() => {
			if (!cancelled) growing.current = null
		})
		return () => {
			cancelled = true
		}
	})

	const gate = createReadyGate(() => host, duration)
	const enter = (): void => {
		growing.current = performance.now()
		setEnteredSig(untrack(revealSignature))
		gate.arm()
	}

	// Arm on mount (bklit's reveal trigger, one task after mount) and re-arm if `revealSignature` changes.
	armReveal(() => host, enter)
	createEffect(revealSignature, (_sig, prev) => {
		if (prev === undefined) return undefined
		const timer = setTimeout(() => {
			enter()
		}, 0)
		return () => clearTimeout(timer)
	})

	const margin = createMemo<ChartMargin>(
		() => ({ ...DEFAULT_MARGIN, ...props.margin }),
		{
			equals: (a, b) =>
				a.top === b.top &&
				a.right === b.right &&
				a.bottom === b.bottom &&
				a.left === b.left,
		},
	)
	const series = createMemo(() => resolveSeries(props.table))
	const bars = createMemo<SeriesBarSpec[]>(() =>
		propsFor<SeriesBarProps>(props.table, 'seriesBar').flatMap((p) =>
			p.dataKey === ''
				? []
				: [
						{
							dataKey: p.dataKey,
							fill: p.fill ?? DEFAULT_LINE_STROKE,
							dotColor: firstColor(p.stroke, p.fill) ?? DEFAULT_LINE_STROKE,
							radius: p.radius ?? 0,
							animate: p.animate ?? true,
							fadedOpacity: p.fadedOpacity ?? 0.3,
						},
					],
		),
	)

	const overlay = new HoverOverlay()
	const {
		geom: hostGeom,
		sync: syncHost,
		drag: dragHost,
		press: pressHost,
	} = useHoverHostSync(hostRef)
	const dragGeom: { current: DragGeom } = {
		current: { left: 0, top: 0, innerWidth: 0, innerHeight: 0 },
	}

	const writeSheet = (snapshot: PlotSnapshot): void => {
		if (!sheet) return
		const css = composedStaticCss({
			uid,
			built: snapshot.built,
			bars: untrack(bars),
			order: untrack(() => props.order),
			series: untrack(series),
		})
		if (sheet.textContent !== css) sheet.textContent = css
	}

	const onBuilt = (snapshot: PlotSnapshot): void => {
		const { built, size } = snapshot
		const m = untrack(margin)
		plot.set(snapshot)
		updateGuidePaint?.(built.guideResources)
		overlay.update(built.overlay, overlayPlotOf(snapshot), m)
		const xStart = built.domains.x[0].getTime()
		hostGeom.current = {
			times: built.hover.times,
			left: m.left,
			xStart,
			xSpan: built.domains.x[1].getTime() - xStart,
			innerWidth: size.innerWidth,
			signs: built.hover.plSigns,
		}
		dragGeom.current = {
			left: m.left,
			top: m.top,
			innerWidth: size.innerWidth,
			innerHeight: Math.max(0, size.innerHeight),
		}
		writeSheet(snapshot)
	}

	onSettled(() => {
		host?.append(overlay.root)
		const snapshot = plot.get()
		if (snapshot) writeSheet(snapshot)
		return () => {
			overlay.root.remove()
		}
	})

	// Legend hover -> host: `data-gc-legend` dims the other series in CSS.
	createEffect(
		() => props.legendHover ?? null,
		(index) => {
			if (!host) return
			if (index === null) clearAttribute(host, 'data-gc-legend')
			else writeAttribute(host, 'data-gc-legend', String(index))
		},
	)

	const { definition, settle } = createComposedBuild(() => ({
		data: props.data,
		xDataKey: xDataKey(),
		table: props.table,
		series: series(),
		bars: bars(),
		order: props.order,
		margin: margin(),
		uid,
		duration: duration(),
		aspectRatio: aspectRatio(),
		barSize: props.barSize,
		maxBarSize: props.maxBarSize,
		barGap: barGap(),
		stacked: stacked(),
		stackGap: stackGap(),
		entered: entered(),
		growing,
		onBuilt,
	}))

	const renderer = createMemo(() =>
		motion(
			erase({
				initial: 'always',
				transition: { type: 'tween', duration: duration() },
			}),
		),
	)

	const tooltipOptions = createMemo(() => {
		const t = propsFor<NonNullable<Parameters<typeof bklitTooltipOptions>[0]>>(
			props.table,
			'tooltip',
		).at(0)
		const colors: Record<string, string> = Object.fromEntries(
			series().map((s) => [s.dataKey, s.stroke]),
		)
		for (const bar of bars()) {
			colors[bar.dataKey] = bar.dotColor
		}
		return bklitTooltipOptions(
			t,
			props.data,
			{
				order: props.order,
				colors,
				bands: bandsForFocus(propsFor<GuideLayer>(props.table, 'guide')),
			},
			(point) => {
				if (!point.markId.startsWith('bar:')) return undefined
				const index: unknown = point.datum?.i
				return typeof index === 'number' ? props.data[index] : undefined
			},
		)
	})

	const { interaction: dragInteraction, onRender: onDragRender } =
		useDragSelect(hostRef, dragGeom, { drag: dragHost, press: pressHost })
	const onRender = (context: Parameters<typeof onDragRender>[0]): void => {
		onDragRender(context)
		settle()
	}

	const times = createMemo(() => {
		const key = xDataKey()
		return props.data.map((row) => dateValue(row[key]).getTime())
	})

	const holdFocus = useKeyboardFocusHold(hostRef, () => dragInteraction.current)
	const onFocusChange = (point: ChartPoint<Row, Date, number> | null): void => {
		holdFocus(erase(point))
		const time = point ? point.xValue.getTime() : null
		const tList = untrack(times)
		const index = time === null ? -1 : tList.indexOf(time)
		const row = index < 0 ? null : (untrack(() => props.data)[index] ?? null)
		focusedStore.set(index >= 0 ? index : null)
		overlay.focus(index < 0 ? null : time, row)
		const snapshot = plot.get()
		if (host && snapshot) {
			const { built, size } = snapshot
			const xSpanMs =
				built.domains.x[1].getTime() - built.domains.x[0].getTime()
			syncPillHost(
				host,
				built.pillTicks.times,
				xSpanMs,
				size.innerWidth,
				index < 0 ? null : time,
			)
			syncHost(index < 0 ? null : time)
			writePresence(host, 'data-gc-bi', index >= 0)
		}
	}

	// Keyed Show wrapper for `revealSignature` (which defaults to "" — falsy if passed raw).
	const replay = createMemo(() => ({ key: revealSignature() }), {
		equals: (a, b) => a.key === b.key,
	})

	const xAccessor = (row: Row): Date => dateValue(row[untrack(xDataKey)])
	const focusRow = createFocusRow(
		() => host,
		() => dragInteraction.current,
		(index) => {
			const snap = plot.get()
			const row = untrack(() => props.data)[index]
			if (!snap || !row) return null
			const m = untrack(margin)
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
	const createChartState = (): ComposedChartState => {
		const snapshot = useOverlayStore(plot)
		const focusedIndex = useOverlayStore(focusedStore)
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
		const barDataKeys = createMemo(() => bars().map((b) => b.dataKey))
		const allLines = createMemo<ChartLineConfig[]>(() => [
			...lines(),
			...bars().map((b) => ({
				dataKey: b.dataKey,
				stroke: b.dotColor,
				strokeWidth: 0,
			})),
		])
		const tooltipData = createMemo(() =>
			tooltipDataOf({
				index: focusedIndex(),
				data: props.data,
				lines: allLines(),
				xScale: xScale(),
				yScales: yScales(),
				yScale: yScale(),
				xAccessor,
			}),
		)
		return {
			data: () => props.data,
			width,
			height,
			innerWidth,
			innerHeight,
			margin,
			xScale,
			yScale,
			yScales,
			lines,
			barDataKeys,
			stacked,
			xAccessor,
			focusedIndex,
			tooltipData,
			focusRow,
			isLoaded: gate.ready,
			host: () => host,
		}
	}

	const hostStyle = () =>
		cssOf({
			width: '100%',
			position: 'relative',
			aspectRatio: aspectRatio(),
			...bklitSurfaceStyle,
			'--gc-enter-ms': `${duration()}ms`,
			...props.style,
		})
	const look = chartLook()

	const hasGuideMotion = () =>
		duration() > 0 && propsFor(props.table, 'guide').length > 0

	return (
		<div
			ref={(el) => {
				host = el
			}}
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="composed"
			data-gc-guide-motion={hasGuideMotion() ? '' : undefined}
			data-gc-hydrating={hydrating() ? '' : undefined}
			data-slot="chart"
			data-gc-kit={uid}
			{...gridAttrsOf(props.table, false)}
			style={hostStyle()}
		>
			<style
				ref={(el) => {
					sheet = el
				}}
			/>
			<Show when={hasHighlight(props.table, series())}>
				<HighlightBandClip id={`${uid}-hlband`} />
			</Show>
			<Show when={replay()} keyed>
				<Chart<Row, Date, number>
					definition={erase(definition())}
					idPrefix={uid}
					renderer={renderer()}
					aspectRatio={parseAspectRatio(aspectRatio())}
					ariaLabel={props.ariaLabel ?? 'Composed chart'}
					ariaDescription={props.ariaDescription}
					onFocusChange={onFocusChange}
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
				<GuideBandTable
					table={props.table}
					data={props.data}
					xKey={xDataKey()}
				/>
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}
