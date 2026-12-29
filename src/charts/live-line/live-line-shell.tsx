// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line-chart.tsx at 9bdabac.
// bklit LiveLineChart on native TanStack Charts: the streaming scroll is the native `motion.path` rolling contract (linear tween one sample interval long), not a rAF loop.
// Config comes from data props compiled into `table` (live-line/live-line-table.ts); see live-line/ for the pieces.
import type { JSX } from '@solidjs/web'

import { motion } from '@tanstack/charts/motion'
import { createMemo, createSignal, createUniqueId, Show } from 'solid-js'

import type { AnyPoint } from '../erased-types'
import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type { ChartTooltipProps } from '../types'
import type {
	LiveLineConfig,
	LiveXAxisConfig,
	LiveYAxisConfig,
} from './carriers'
import type { LiveLineChartProps, LiveLinePoint } from './live-line-props'
import type { Momentum } from './momentum'

import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { erase } from '../erased-types'
import { useParentSizeWidth } from '../size/parent-size-arm'
import { cssOf } from '../style'
import { propsFor } from '../table'
import { bklitSurfaceStyle } from '../theme'
import { BklitTooltipBody } from '../tooltip/tooltip-body'
import { liveRowOf } from './definition'
import { useLiveBuilt } from './live-built'
import { useLiveFocus } from './live-focus'
import { defaultFormatTime, defaultFormatValue } from './live-format'
import { useLiveFrame } from './live-frame-build'
import { parseHeight, useLivePlot } from './live-geometry'
import { liveHostVars } from './live-host-style'
import { LivePillFilter } from './live-pill'
import { LivePulse } from './live-pulse'
import { TICK_FADE_CSS } from './live-tick-fade'
import { liveTooltipEqual, useLiveTooltipOptions } from './live-tooltip'
import { LiveYLabels, Y_LABEL_GAP } from './live-ylabels'

const DEFAULT_MARGIN: ChartMargin = { top: 24, right: 16, bottom: 32, left: 16 }
const LERP_SPEED = 0.08

/** Reactive chart state passed to `LiveLineShell`'s `overlay` render function. */
export interface LiveLineChartState {
	/** Streaming samples currently passed to the chart. */
	readonly data: () => readonly LiveLinePoint[]
	/** Latest live target value. */
	readonly value: () => number
	/** Measured chart width in px. */
	readonly width: () => number
	/** Chart height in px. */
	readonly height: () => number
	/** Inner plot width in px. */
	readonly innerWidth: () => number
	/** Inner plot height in px. */
	readonly innerHeight: () => number
	/** Resolved margins around the plot area in px. */
	readonly margin: () => ChartMargin
	/** Current trend momentum (`"up"`, `"down"`, or `"flat"`). */
	readonly momentum: () => Momentum
	/** Whether scrolling is paused. */
	readonly paused: () => boolean
	/** Currently scrubbed/focused sample point (`{ time, value }`), or `null`. */
	readonly focusedPoint: () => LiveLinePoint | null
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface LiveLineShellProps extends LiveLineChartProps {
	/** Role -> props table built from the data props (live-line/live-line-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the chart host with live accessors for stream geometry, momentum and focus state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: LiveLineChartState) => JSX.Element
}

/** A real-time line chart that scrolls with the clock. Append samples to `data` and pass the latest `value`. It draws after mount, so the server renders an empty shell. */
export function LiveLineShell(props: LiveLineShellProps) {
	const uid = `l${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}

	const dataKey = () => props.dataKey ?? 'value'
	const windowSecs = () => props.window ?? 30
	const numXTicks = () => props.numXTicks ?? 5
	const nowOffsetUnits = () => props.nowOffsetUnits ?? 0
	const exaggerate = () => props.exaggerate ?? false
	const lerpSpeed = () => props.lerpSpeed ?? LERP_SPEED
	const paused = () => props.paused ?? false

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
	const line = createMemo(() =>
		propsFor<LiveLineConfig>(props.table, 'liveLine').at(0),
	)
	const xAxis = createMemo(() =>
		propsFor<LiveXAxisConfig>(props.table, 'liveXAxis').at(0),
	)
	const yAxis = createMemo(() =>
		propsFor<LiveYAxisConfig>(props.table, 'liveYAxis').at(0),
	)
	const tooltipCfg = createMemo(() =>
		propsFor<ChartTooltipProps>(props.table, 'tooltip').at(0),
	)

	const key = () => line()?.dataKey ?? dataKey()
	const formatValue = () => line()?.formatValue ?? defaultFormatValue
	const formatTime = () => xAxis()?.formatTime ?? defaultFormatTime
	const tooltipEnabled = () => tooltipCfg() !== undefined
	const height = () => parseHeight(props.style?.height)
	const innerHeight = () =>
		Math.max(0, height() - margin().top - margin().bottom)

	// Host width for the plot geometry. bklit mounts under `<ParentSize debounceTime={10}>` (live-line-chart.tsx:663); the first width arrives on the same chain (observer, then one frame; size/parent-size-arm.ts).
	// The frame builder and plot geometry (`useLivePlot`, `useLiveFrame`) need the width before the first scene, so TanStack's host cannot size this chart (TanStack-native host sizing only brings a first-layout paint).
	// Later widths come from the renderer's scene, `onRender({ scene })` (`ChartScene extends ChartSize`, dom-types.ts:243).
	const measuredWidth = useParentSizeWidth(() => host)
	const [sceneWidth, setSceneWidth] = createSignal(0)
	const width = () => sceneWidth() || Math.round(measuredWidth() ?? 0)
	const rightAxis = () => yAxis()?.position === 'right'

	const plot = useLivePlot(() => ({
		width: width(),
		data: props.data,
		windowSecs: windowSecs(),
		numXTicks: numXTicks(),
		nowOffsetUnits: nowOffsetUnits(),
		margin: margin(),
		rightAxis: rightAxis(),
	}))

	const minGap = () => yAxis()?.minGap ?? 36
	const { frame, state, yPick } = useLiveFrame(() => {
		const p = plot()
		return {
			width: width(),
			data: props.data,
			value: props.value,
			dataKey: key(),
			top: margin().top,
			windowSecs: windowSecs(),
			exaggerate: exaggerate(),
			lerpSpeed: lerpSpeed(),
			paused: paused(),
			pxPerMs: p.pxPerMs,
			plotWidth: p.plotWidth,
			stepSecs: p.stepSecs,
			innerHeight: innerHeight(),
			minGap: minGap(),
			plotRight: p.plotRight,
			rollEdge: p.rollEdge,
		}
	})

	const stroke = () => line()?.stroke ?? 'var(--chart-line-primary)'
	const momentumStroke = () => {
		const f = frame()
		const mc = line()?.momentumColors
		return f && mc ? mc[f.momentum] : stroke()
	}
	const dotColor = () => {
		const f = frame()
		const s = stroke()
		const dotPalette = line()?.momentumColors ?? {
			up: 'var(--chart-1)',
			down: 'var(--chart-5)',
			flat: s,
		}
		return f ? dotPalette[f.momentum] : s
	}

	const { built, hoverBounds, pad, headCss, introEaseCss } = useLiveBuilt(
		() => {
			const p = plot()
			return {
				frame: frame(),
				width: width(),
				margin: margin(),
				plotMargin: p.plotMargin,
				innerHeight: innerHeight(),
				windowSecs: windowSecs(),
				numXTicks: numXTicks(),
				lerpSpeed: lerpSpeed(),
				pxPerMs: p.pxPerMs,
				uid,
				dataKey: key(),
				momentumStroke: momentumStroke(),
				dotColor: dotColor(),
				line: line(),
				xAxis: xAxis(),
				yAxis: yAxis(),
				tooltipCfg: tooltipCfg(),
				tooltipEnabled: tooltipEnabled(),
				formatValue: formatValue(),
				formatTime: formatTime(),
			}
		},
	)

	// First paint skips the entrance; every later update is the roll.
	const renderer = motion({ initial: false })
	const tooltipOptions = useLiveTooltipOptions(() => ({
		formatTime: formatTime(),
		formatValue: formatValue(),
		dataKey: key(),
		stroke: momentumStroke(),
		tooltipCfg: tooltipCfg(),
	}))
	const { onRender, onFocusChange: rawFocusChange } = useLiveFocus({
		hostRef,
		frame,
		state,
		hoverBounds,
		left: () => margin().left,
		top: () => margin().top,
		innerHeight,
		pxPerMs: () => plot().pxPerMs,
		hosted: createMemo(() => built() !== null),
		setSceneWidth,
	})
	const focusedStore = createOverlayStore<LiveLinePoint | null>(
		null,
		(a, b) => a?.time === b?.time && a?.value === b?.value,
	)
	const onFocusChange = (
		point: { x: number; datum?: unknown } | null,
	): void => {
		rawFocusChange(point)
		const row = liveRowOf(point)
		focusedStore.set(row ? { time: row.t / 1000, value: row.v } : null)
	}
	const createChartState = (): LiveLineChartState => {
		const focusedPoint = useOverlayStore(focusedStore)
		return {
			data: () => props.data,
			value: () => props.value,
			width,
			height,
			innerWidth: () => plot().plotWidth,
			innerHeight,
			margin,
			momentum: () => frame()?.momentum ?? 'flat',
			paused,
			focusedPoint,
			host: () => host,
		}
	}

	const look = chartLook()
	const hostStyle = createMemo((): Record<string, string> => {
		const b = built()
		const userStyle = cssOf(props.style)
		const h = `${height()}px`
		if (!b) {
			return { width: '100%', ...userStyle, height: h }
		}
		const p = plot()
		return {
			width: '100%',
			position: 'relative',
			...bklitSurfaceStyle,
			...userStyle,
			height: h,
			...liveHostVars({
				frame: frame(),
				pad: pad(),
				bklitWidth: p.bklitWidth,
				plotRight: p.plotRight,
				plotLeft: margin().left,
				clipExt: p.clipExt,
				lerpSpeed: lerpSpeed(),
				introEaseCss: introEaseCss(),
				fillRamp: b.fillRamp,
			}),
		}
	})

	const activeFrame = () => (built() ? frame() : null)
	const pulseFrame = () => (line()?.pulse !== false ? frame() : null)

	return (
		<div
			ref={(el) => {
				host = el
			}}
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="liveline"
			data-uid={built() ? uid : undefined}
			data-slot={built() ? 'chart' : undefined}
			data-gc-rolling={built() && activeFrame()?.seed !== true ? '' : undefined}
			data-gc-jump={(() => {
				const f = activeFrame()
				return f?.jump === true && !f.seed ? f.parity : undefined
			})()}
			data-gc-roll={(() => {
				const f = activeFrame()
				return f && !f.seed ? f.parity : undefined
			})()}
			style={hostStyle()}
		>
			<Show when={built()}>
				{(b) => (
					<>
						<style>{TICK_FADE_CSS + headCss()}</style>
						{/* bklit's LiveYAxis: an absolute inset-0, pointer-events-none layer over the plot (live-y-axis.tsx:188-191). It comes first
						    so the line's chart (and its tooltip) paints above it. */}
						<Show when={frame()}>
							{(f) => (
								<LiveYLabels
									frame={f()}
									roll={state}
									pick={yPick}
									height={height()}
									margin={plot().plotMargin}
									top={margin().top}
									innerHeight={innerHeight()}
									minGap={minGap()}
									lerp={lerpSpeed()}
									allowDecimals={yAxis()?.allowDecimals !== false}
									position={yAxis()?.position ?? 'left'}
									format={yAxis()?.formatValue ?? formatValue()}
									labelBox={
										(rightAxis() ? margin().right : margin().left) - Y_LABEL_GAP
									}
									labelShift={plot().labelShift}
								/>
							)}
						</Show>
						<Chart
							definition={erase(b().definition)}
							idPrefix={uid}
							renderer={renderer}
							height={height()}
							ariaLabel={props.ariaLabel ?? 'Live line chart'}
							ariaDescription={props.ariaDescription}
							onRender={erase(onRender)}
							onFocusChange={onFocusChange as (point: AnyPoint | null) => void}
							tooltipEqual={liveTooltipEqual}
							renderTooltipBody={(context) => (
								<BklitTooltipBody
									points={context.points as readonly AnyPoint[]}
									options={tooltipOptions()}
								/>
							)}
						/>
						<Show when={pulseFrame()}>
							{(f) => (
								<LivePulse
									frame={f()}
									color={dotColor()}
									dotSize={line()?.dotSize ?? 4}
									width={width()}
									innerHeight={innerHeight()}
									margin={plot().plotMargin}
								/>
							)}
						</Show>
						<LivePillFilter />
					</>
				)}
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}
