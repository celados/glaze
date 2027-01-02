// Ported from bklit-tanstack-charts (MIT) migrated/charts/bar-chart.tsx at 9bdabac.
// Bklit BarChart shell on native TanStack Charts: builds one `defineChart` definition (bar);
// the `motion()` renderer plays the staggered grow-from-baseline entrance.
import type { JSX } from '@solidjs/web'
import type { ScaleBand, ScaleLinear } from 'd3-scale'

import { isServer } from '@solidjs/web'
import { motion } from '@tanstack/charts/motion'
import { scaleBand } from 'd3-scale'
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

import type { ChartStatus } from '../../motion/chart/phase'
import type { guidePaintResource } from '../cartesian/guide-resources'
import type { AnyPoint } from '../erased-types'
import type { StyleInput } from '../style'
import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type { BarLayerProps } from './bar-table'
import type { BarXAxisProps } from './carriers'
import type { TickFade } from './hover'
import type { Row } from './model'

import {
	clearAttribute,
	clearVar,
	raiseAttribute,
	writeHoverIndex,
	writeVar,
} from '../../motion/chart/host-write'
import { HoverOverlay } from '../../motion/chart/hover-overlay'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { createFocusRow } from '../cartesian/chart-context-focus'
import { valueScale } from '../cartesian/context-bridge'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { focusEmptyHiddenCss, readyGateCss } from '../cartesian/gate-css'
import { GuidePaintHost } from '../cartesian/guide-paint-host'
import { typedAttr } from '../css-hooks'
import { createReadyGate } from '../entrance/reveal-arm'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { BarLoadingSkeleton } from '../loading/bar-skeleton'
import { keyStarts } from '../renderer-dom'
import { createResizeBox } from '../size/use-resize-box'
import { cssOf } from '../style'
import { propsFor } from '../table'
import {
	bklitSurfaceStyle,
	DEFAULT_ANIMATION_MS,
	DEFAULT_MARGIN,
	parseAspectRatio,
} from '../theme'
import { useInteractionHandle, useTouchInert } from '../touch-focus'
import { createDataUpdated } from '../use-data-updated'
import { buildBarDefinition } from './definition'
import { buildDepthMarks, depthBarMark } from './depth'
import { hasDepth, registerDepth } from './depth-feature'
import { barDimCss, FOCUS_X_VAR, MAX_INDEX } from './hover'
import { resolveBarSeries } from './model'
import { BarTooltipBody } from './tooltip'

registerDepth({ marks: buildDepthMarks, bar: depthBarMark })

const HOVER_ON_ATTR = 'data-gc-on'
const FILL_HOST_STYLE = { height: '100%' }
// bklit bar-chart.tsx:54-55: skeleton bars when `data` is empty.
const FALLBACK_LOADING_BARS = 12

/** Direction the bars grow: `"vertical"` (columns) or `"horizontal"` (rows). */
export type BarOrientation = 'vertical' | 'horizontal'

/** Reactive chart state passed to `BarShell`'s `overlay` render function. */
export interface BarChartState {
	/** The category rows currently plotted. */
	readonly data: () => readonly Row[]
	/** Chart width in px. */
	readonly width: () => number
	/** Chart height in px. */
	readonly height: () => number
	/** Inner plot width in px. */
	readonly innerWidth: () => number
	/** Inner plot height in px. */
	readonly innerHeight: () => number
	/** Resolved margins around the plot area in px. */
	readonly margin: () => ChartMargin
	/** Bar orientation (`"vertical"` or `"horizontal"`). */
	readonly orientation: () => BarOrientation
	/** Whether bars are stacked. */
	readonly stacked: () => boolean
	/** Band scale mapping category names to pixel positions inside the plot area. */
	readonly barScale: () => ScaleBand<string>
	/** Linear value scale mapping data values to plot pixels. */
	readonly yScale: () => ScaleLinear<number, number>
	/** Width (vertical) or height (horizontal) of one category band in px. */
	readonly bandWidth: () => number
	/** Reads the category key from a data row. */
	readonly barXAccessor: (row: Row) => string
	/** Index of the focused/hovered category, or `null`. */
	readonly hoveredBarIndex: () => number | null
	/** Focused/hovered data row, or `null`. */
	readonly hoveredRow: () => Row | null
	/** Programmatically focuses a category by index (`null` clears). */
	readonly setHoveredBarIndex: (index: number | null) => void
	/** `true` once the entrance animation has finished. */
	readonly isLoaded: () => boolean
	/** Current chart status (`"loading"` or `"ready"`). */
	readonly status: () => ChartStatus
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface BarShellProps {
	readonly data: readonly Row[]
	/** Role -> props, in paint order (`bar/bar-table.ts`). */
	readonly table: ChildTable
	readonly xDataKey?: string
	readonly animationDuration?: number
	readonly margin?: Partial<ChartMargin>
	readonly aspectRatio?: string
	readonly class?: string
	readonly style?: StyleInput
	readonly barGap?: number
	readonly orientation?: BarOrientation
	readonly stacked?: boolean
	readonly stackGap?: number
	readonly squareSnap?: {
		readonly squareGap: number
		readonly groupGap?: number
		readonly fit?: boolean
	}
	readonly ariaLabel?: string
	readonly ariaDescription?: string
	readonly status?: ChartStatus
	/** Series index a legend hovers: every other series dims, `null` dims nothing. */
	readonly legendHover?: number | null
	/** Custom overlay rendered inside the chart host with live accessors for scales and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: BarChartState) => JSX.Element
}

/** Public data-props interface of `BarChart`. */
export interface BarChartProps
	extends Omit<BarShellProps, 'table' | 'overlay'>, BarLayerProps {}

function BarLoadingOverlay(props: {
	readonly host: () => HTMLDivElement | undefined
	readonly dataLength: number
	readonly margin: ChartMargin
}) {
	const size = createResizeBox(props.host, undefined, true)
	const innerWidth = () =>
		Math.max(0, size().width - props.margin.left - props.margin.right)
	const innerHeight = () =>
		Math.max(0, size().height - props.margin.top - props.margin.bottom)
	const style = () =>
		cssOf({
			position: 'absolute',
			left: props.margin.left,
			top: props.margin.top,
			overflow: 'visible',
			pointerEvents: 'none',
		})
	return (
		<svg
			aria-hidden="true"
			height={innerHeight()}
			style={style()}
			width={innerWidth()}
		>
			<BarLoadingSkeleton
				barCount={
					props.dataLength > 0 ? props.dataLength : FALLBACK_LOADING_BARS
				}
				innerHeight={innerHeight()}
				innerWidth={innerWidth()}
			/>
		</svg>
	)
}

export function BarShell(props: BarShellProps) {
	const xDataKey = () => props.xDataKey ?? 'name'
	const animationDuration = () =>
		props.animationDuration ?? DEFAULT_ANIMATION_MS
	const aspectRatio = () => props.aspectRatio ?? '2 / 1'
	const barGap = () => props.barGap ?? 0.2
	const orientation = (): BarOrientation => props.orientation ?? 'vertical'
	const horizontal = () => orientation() === 'horizontal'
	const stacked = () => props.stacked ?? false
	const stackGap = () => props.stackGap ?? 0
	const loading = () => (props.status ?? 'ready') === 'loading'
	const legendHovered = () => props.legendHover ?? null

	// Keyed on its values so an inline `squareSnap` object does not rebuild the definition.
	const squareSnap = createMemo(
		() => {
			const snap = props.squareSnap
			return snap === undefined
				? undefined
				: {
						squareGap: snap.squareGap,
						groupGap: snap.groupGap,
						fit: snap.fit,
					}
		},
		{
			equals: (a, b) =>
				a?.squareGap === b?.squareGap &&
				a?.groupGap === b?.groupGap &&
				a?.fit === b?.fit,
		},
	)

	let host: HTMLDivElement | undefined
	let latestGuidePaint:
		| Parameters<ReturnType<typeof guidePaintResource>>[0]
		| undefined
	let updateGuidePaint: ReturnType<typeof guidePaintResource> | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	useTouchInert(hostRef)
	const fillHeight = () => props.style?.aspectRatio === 'unset'

	// The hover indicator (rule, dots, date pill) is an element we own, appended to the host and moved imperatively.
	const overlay = new HoverOverlay()
	onSettled(() => {
		host?.append(overlay.root)
		return () => {
			overlay.root.remove()
		}
	})

	// Custom marks (squares, depth) only animate enter when they join a painted scene, so charts that have them
	// paint a seeded first build, then one `entered` flip builds the full definition and the update tweens it in.
	const [entered, setEntered] = createSignal(false)
	const clock: { at: number | null } = { at: null }
	const uid = `b${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
	})

	const series = createMemo(() => resolveBarSeries(props.table))
	const needsSeed = createMemo(
		() => series().some((s) => s.squares) || hasDepth(props.table),
	)
	const seed = () => needsSeed() && !entered()
	// Flip `entered` after `<Chart>` has mounted the seeded scene (microtask after the flush).
	createEffect(needsSeed, (needs) => {
		if (!needs) return undefined
		let cancelled = false
		queueMicrotask(() => {
			if (!cancelled) setEntered(true)
		})
		return () => {
			cancelled = true
		}
	})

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

	// The plot rect comes from each scene render (`scene.chart`), so hover reads it without measuring the host.
	const plotRef = { current: { left: 0, top: 0, width: 0, height: 0 } }
	const plot = () => plotRef.current
	// External overlay stores: zero Solid reactivity unless `props.overlay` is mounted.
	const plotStore = createOverlayStore(
		{ width: 0, height: 0, innerWidth: 0, innerHeight: 0 },
		(a, b) =>
			a.width === b.width &&
			a.height === b.height &&
			a.innerWidth === b.innerWidth &&
			a.innerHeight === b.innerHeight,
	)
	const hoveredStore = createOverlayStore<number | null>(null)
	const updated = createDataUpdated(() => props.data)

	const built = createMemo(() =>
		buildBarDefinition({
			data: props.data,
			xKey: xDataKey(),
			table: props.table,
			series: series(),
			margin: resolvedMargin(),
			barGap: barGap(),
			animationDuration: animationDuration(),
			uid,
			horizontal: horizontal(),
			stacked: stacked(),
			stackGap: stackGap(),
			squareSnap: squareSnap(),
			seed: seed(),
			clock,
			updated: updated(),
			plot,
			loading: loading(),
			onGuidePaint: (resources) => {
				latestGuidePaint = resources
				updateGuidePaint?.(resources)
			},
		}),
	)

	const renderer = createMemo(() =>
		motion(
			erase({
				initial: 'always',
				transition: { type: 'tween', duration: animationDuration() },
			}),
		),
	)

	const categories = createMemo(() => {
		const key = xDataKey()
		return props.data.map((d) => String(d[key]))
	})
	const { interaction: barInteraction, onRender: onBarRender } =
		useInteractionHandle()

	// The overlay is rebuilt only when the model or the plot rect changes: a draw that moved nothing leaves it alone.
	let placedModel: unknown = null
	let placedKey = ''
	const onRender = (context: Parameters<typeof onBarRender>[0]): void => {
		onBarRender(context)
		const { chart } = context.scene
		plotRef.current = {
			left: chart.x,
			top: chart.y,
			width: chart.width,
			height: chart.height,
		}
		const margin = untrack(resolvedMargin)
		plotStore.set({
			width: chart.x + chart.width + margin.right,
			height: chart.y + chart.height + margin.bottom,
			innerWidth: chart.width,
			innerHeight: chart.height,
		})
		const key = `${chart.x},${chart.y},${chart.width},${chart.height}`
		const currentBuilt = untrack(built)
		const isHorizontal = untrack(horizontal)
		if (placedModel !== currentBuilt.overlay || placedKey !== key) {
			placedModel = currentBuilt.overlay
			placedKey = key
			overlay.update(
				currentBuilt.overlay,
				{
					height: chart.y + chart.height + margin.bottom,
					innerWidth: chart.width,
					innerHeight: chart.height,
					xDomain: [0, 1],
					yDomains: isHorizontal ? {} : { y: currentBuilt.valueDomain },
				},
				margin,
			)
		}
	}

	// bklit `canInteract = isLoaded` (bar-chart.tsx:549), set by a setTimeout at animationDuration + staggerMs,
	// staggerMs = data.length > 1 ? animationDuration * 0.4 : 0.
	const readyDuration = () =>
		animationDuration() +
		(props.data.length > 1 ? animationDuration() * 0.4 : 0)
	const gate = createReadyGate(() => host, readyDuration)
	createEffect(loading, (isLoading) => {
		if (!isLoading) {
			gate.arm()
		} else {
			clock.at = null
		}
	})

	const tooltipOptions = createMemo(() => ({
		order: series().map((s) => s.key),
		colors: Object.fromEntries(series().map((s) => [s.key, s.fill])),
		horizontal: horizontal(),
	}))

	const scope = `[data-gc-bar="${uid}"]`
	const tickerHalfWidth = () =>
		propsFor<BarXAxisProps>(props.table, 'barXAxis').at(0)?.tickerHalfWidth ??
		50
	const staticCss = createMemo(() => {
		const isHorizontal = horizontal()
		const hasSeries = series().length > 0
		const currentBuilt = built()
		const prefix = `${isHorizontal ? 'y' : 'x'}-tick-label:`
		let tickFade: TickFade | null = null
		if (hasSeries) {
			const ms = isHorizontal ? 150 : 400
			tickFade = isHorizontal
				? { prefix, ms, positions: currentBuilt.tickPositions }
				: {
						prefix,
						ramp: tickerHalfWidth(),
						ms,
						positions: currentBuilt.tickPositions,
					}
		}
		const dim = barDimCss(
			scope,
			currentBuilt.hover,
			tickFade,
			currentBuilt.tickPositions.length,
		)
		const radius = `min(calc(attr(rx type(<number>)) * 1px),calc(attr(${isHorizontal ? 'height' : 'width'} type(<number>)) * .5px))`
		const corners = typedAttr(
			`${scope} rect${keyStarts('bars:')}[rx]{rx:${radius};ry:${radius}}`,
		)
		return `${scope}[data-gc-status="loading"] .ts-chart-host{pointer-events:none}${readyGateCss(scope, true)}${scope}:not([data-gc-ready]) .gc-hov{visibility:hidden}${focusEmptyHiddenCss(scope)}${dim}${corners}`
	})

	// Mirror the hovered category onto the host imperatively (no render, no rebuild).
	let focusedIndex = -1
	let focusedRow: Row | null = null
	let appliedIndex = Number.NaN
	const applyHover = (): void => {
		const el = host
		if (!el) return
		const index = focusedIndex
		if (index === appliedIndex) return
		appliedIndex = index
		if (index < 0 || focusedRow === null) {
			clearAttribute(el, HOVER_ON_ATTR)
			overlay.focus(null, null)
			writeHoverIndex(el, null)
			clearVar(el, FOCUS_X_VAR)
			return
		}
		overlay.focus(index, focusedRow)
		if (!el.hasAttribute(HOVER_ON_ATTR)) {
			raiseAttribute(el, HOVER_ON_ATTR)
		}
		writeHoverIndex(el, index >= MAX_INDEX ? null : index)
		const isHorizontal = untrack(horizontal)
		if (isHorizontal) {
			clearVar(el, FOCUS_X_VAR)
		} else {
			const cats = untrack(categories)
			const gap = untrack(barGap)
			const left = untrack(resolvedMargin).left
			const band = scaleBand()
				.domain(cats)
				.range([0, plotRef.current.width])
				.padding(gap)
			writeVar(
				el,
				FOCUS_X_VAR,
				((band(cats[index] ?? '') ?? 0) + band.bandwidth() / 2 + left).toFixed(
					2,
				),
			)
		}
	}
	// If layout inputs change while a category is hovered, re-sync the host focus var.
	createEffect(
		() =>
			[horizontal(), categories(), barGap(), resolvedMargin().left] as const,
		() => {
			appliedIndex = Number.NaN
			applyHover()
		},
	)

	const holdFocus = useKeyboardFocusHold(hostRef, () => barInteraction.current)
	const onFocusChange = (point: { datum: unknown } | null): void => {
		holdFocus(erase(point))
		// SAFETY: every datum of this chart is a BarDatum ({ index, source }), set by buildBarData.
		const datum = point?.datum as { index: number; source: Row } | undefined
		if (datum) {
			focusedIndex = datum.index
			focusedRow = datum.source
		} else {
			focusedIndex = -1
			focusedRow = null
		}
		hoveredStore.set(focusedIndex >= 0 ? focusedIndex : null)
		applyHover()
	}

	const barXAccessor = (row: Row): string => String(row[untrack(xDataKey)])
	const setHoveredBarIndex = createFocusRow(
		() => host,
		() => barInteraction.current,
		(index) => {
			const cats = untrack(categories)
			const cat = cats[index]
			if (cat === undefined) return null
			const p = plotRef.current
			const isHorizontal = untrack(horizontal)
			const band = scaleBand()
				.domain(cats)
				.range([0, isHorizontal ? p.height : p.width])
				.padding(untrack(barGap))
			const pos = (band(cat) ?? 0) + band.bandwidth() / 2
			return isHorizontal
				? { x: p.left + p.width / 2, y: p.top + pos }
				: { x: p.left + pos, y: p.top + p.height / 2 }
		},
	)
	const createChartState = (): BarChartState => {
		const box = useOverlayStore(plotStore)
		const hoveredBarIndex = useOverlayStore(hoveredStore)
		const barScale = createMemo(() =>
			scaleBand()
				.domain(categories())
				.range([0, horizontal() ? box().innerHeight : box().innerWidth])
				.padding(barGap()),
		)
		const yScale = createMemo(() => {
			const domain = built().valueDomain
			return horizontal()
				? valueScale(domain, box().innerWidth).range([0, box().innerWidth])
				: valueScale(domain, box().innerHeight)
		})
		return {
			data: () => props.data,
			width: () => box().width,
			height: () => box().height,
			innerWidth: () => box().innerWidth,
			innerHeight: () => box().innerHeight,
			margin: resolvedMargin,
			orientation,
			stacked,
			barScale,
			yScale,
			bandWidth: () => barScale().bandwidth(),
			barXAccessor,
			hoveredBarIndex,
			hoveredRow: () => {
				const idx = hoveredBarIndex()
				return idx === null ? null : (props.data[idx] ?? null)
			},
			setHoveredBarIndex,
			isLoaded: gate.ready,
			status: () => props.status ?? 'ready',
			host: () => host,
		}
	}

	const hasGuideMotion = () =>
		animationDuration() > 0 && propsFor(props.table, 'guide').length > 0
	const hostStyle = () =>
		cssOf({
			width: '100%',
			position: 'relative',
			aspectRatio: aspectRatio(),
			...bklitSurfaceStyle,
			'--gc-guide-delay': hasGuideMotion() ? `${readyDuration()}ms` : undefined,
			...props.style,
		})
	const look = chartLook()

	return (
		<div
			ref={(el) => {
				host = el
			}}
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="bar"
			data-gc-guide-motion={hasGuideMotion() ? '' : undefined}
			data-gc-hydrating={hydrating() ? '' : undefined}
			data-gc-bar={uid}
			data-gc-status={loading() ? 'loading' : undefined}
			data-legend={
				legendHovered() !== null && (legendHovered() ?? 0) < MAX_INDEX
					? legendHovered()!
					: undefined
			}
			{...built().gridAttrs}
			data-slot="chart"
			style={hostStyle()}
		>
			<Chart
				idPrefix={uid}
				definition={erase(built().definition)}
				renderer={renderer()}
				aspectRatio={fillHeight() ? undefined : parseAspectRatio(aspectRatio())}
				style={fillHeight() ? FILL_HOST_STYLE : undefined}
				ariaLabel={props.ariaLabel ?? 'Bar chart'}
				ariaDescription={props.ariaDescription}
				onFocusChange={onFocusChange as (point: AnyPoint | null) => void}
				onRender={erase(onRender)}
				renderTooltipBody={(context) => (
					<BarTooltipBody
						points={context.points as readonly AnyPoint[]}
						options={tooltipOptions()}
					/>
				)}
			/>
			<GuidePaintHost
				// solid-guard-ignore hidden-state: one-shot initial snapshot before GuidePaintHost binds imperative updateGuidePaint
				initial={latestGuidePaint}
				bind={(update) => {
					updateGuidePaint = update
				}}
			/>
			<Show when={staticCss()}>{(css) => <style>{css()}</style>}</Show>
			<Show when={loading()}>
				<BarLoadingOverlay
					host={() => host}
					dataLength={props.data.length}
					margin={resolvedMargin()}
				/>
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}
