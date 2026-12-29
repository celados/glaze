// Ported from bklit-tanstack-charts (MIT) migrated/charts/candlestick-chart.tsx at 9bdabac.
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

import type { EnterTransition } from '../../motion/chart/phase'
import type { ChartPoint } from '../../primitives/chart'
import type { TooltipData } from '../cartesian/context-types'
import type { AnyPoint } from '../erased-types'
import type { StyleInput } from '../style'
import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type {
	BklitTooltipCarrier,
	TooltipBodyOptions,
} from '../tooltip/tooltip-body'
import type { CandlestickLayerProps } from './candlestick-table'
import type { Candle } from './definition'

import { writeFocusHost } from '../../motion/chart/host-write'
import { HoverOverlay } from '../../motion/chart/hover-overlay'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { createFocusRow } from '../cartesian/chart-context-focus'
import {
	timeScale,
	tooltipDataOf,
	valueScale,
} from '../cartesian/context-bridge'
import {
	OWN_PILL_NAMES,
	pillTickStaticCss,
	syncPillHost,
} from '../cartesian/date-pill'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { focusEmptyHiddenCss } from '../cartesian/gate-css'
import { ReferenceAreaResources } from '../cartesian/reference-area-resources'
import { DEFAULT_Y_AXIS_ID, toDate } from '../cartesian/series'
import { createReadyGate } from '../entrance/reveal-arm'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { createResizeBox } from '../size/use-resize-box'
import { cssOf } from '../style'
import { propsFor } from '../table'
import {
	bklitSurfaceStyle,
	DEFAULT_ANIMATION_MS,
	DEFAULT_MARGIN,
	parseAspectRatio,
} from '../theme'
import { BklitTooltipBody, bklitTooltipOptions } from '../tooltip/tooltip-body'
import { useInteractionHandle, usePressGuard } from '../touch-focus'
import { buildCandlestickDefinition, CANDLE_HOVER_CSS } from './definition'

export interface OHLCDataPoint {
	/** String-keyed so a row is assignable to the definition's `Candle` record without a cast. */
	readonly [key: string]: unknown
	/** Time of the candle. Must be a `Date` (the x key is `xDataKey`, default `"date"`). */
	date: Date
	/** Opening price. */
	open: number
	/** Highest price of the period. */
	high: number
	/** Lowest price of the period. */
	low: number
	/** Closing price. A candle with `close >= open` is positive. */
	close: number
}

/** Reactive chart state passed to `CandlestickShell`'s `overlay` render function. */
export interface CandlestickChartState {
	/** The OHLC candle rows currently plotted. */
	readonly data: () => readonly OHLCDataPoint[]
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
	/** Price y scale mapping values to plot y pixels. */
	readonly yScale: () => ScaleLinear<number, number>
	/** Slot width per candle in px. */
	readonly columnWidth: () => number
	/** Candle body width in px. */
	readonly bandWidth: () => number
	/** Reads the time `Date` from a candle row. */
	readonly xAccessor: (row: OHLCDataPoint) => Date
	/** Index of the hovered/focused candle, or `null`. */
	readonly hoveredCandleIndex: () => number | null
	/** Hovered/focused candle row, or `null`. */
	readonly hoveredCandle: () => OHLCDataPoint | null
	/** Focused row, index, plot `x` and close `yPositions`, or `null`. */
	readonly tooltipData: () => TooltipData | null
	/** Programmatically focuses candle `index`, or clears focus for `null`. */
	readonly setHoveredCandleIndex: (index: number | null) => void
	/** `true` once the entrance animation has finished. */
	readonly isLoaded: () => boolean
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface CandlestickShellProps {
	/** The candles to plot, one row per period. */
	readonly data: readonly OHLCDataPoint[]
	/** Role -> props (`candlestick/candlestick-table.ts`). */
	readonly table: ChildTable
	/**
	 * Key of the time value in each row. The value must be a `Date` or something `new Date()` accepts.
	 * @default "date"
	 */
	readonly xDataKey?: string
	/**
	 * Space around the plot area in pixels. Missing sides use the default.
	 * @default { top: 40, right: 40, bottom: 40, left: 40 }
	 */
	readonly margin?: Partial<ChartMargin>
	/**
	 * Duration of the entrance in milliseconds.
	 * @default 1100
	 */
	readonly animationDuration?: number
	/** Customizes the entrance: a spring, or a cubic-bezier tween with a `duration` in seconds. */
	readonly enterTransition?: EnterTransition
	/** Changing this string replays the entrance animation. */
	readonly revealSignature?: string
	/**
	 * CSS aspect ratio of the chart, as `"width / height"`.
	 * @default "2 / 1"
	 */
	readonly aspectRatio?: string
	/** Extra CSS class name for the chart container. */
	readonly class?: string
	/**
	 * Inline styles for the chart container. `aspectRatio: "unset"` or an explicit `height` makes the chart fill the container height.
	 */
	readonly style?: StyleInput
	/**
	 * Gap between candle slots as a fraction of the slot width (0-1). Ignored when `candleWidth` is set.
	 * @default 0.2
	 */
	readonly candleGap?: number
	/** Fixed candle body width in px. When unset, candles size to the spacing between them. */
	readonly candleWidth?: number
	/** Visible x range as `[start, end]`, used for brush zoom. */
	readonly xDomain?: readonly [Date, Date]
	/** Length of the full dataset while `xDomain` zooms into part of it. */
	readonly xDomainSlotCount?: number
	/**
	 * Accessible name of the chart.
	 * @default "Candlestick chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart, exposed as `aria-description`. */
	readonly ariaDescription?: string
	/** Legend hover index (`0` = positive, `1` = negative, `null` = none). */
	readonly legendHover?: number | null
	/** Custom overlay rendered inside the chart host with live accessors for scales and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: CandlestickChartState) => JSX.Element
}

/** Public data-props interface of `CandlestickChart`. */
export interface CandlestickChartProps
	extends
		Omit<CandlestickShellProps, 'table' | 'overlay'>,
		CandlestickLayerProps {}

const CLOSE_COLOR = 'var(--chart-line-primary)'
const FILL_HOST_STYLE = { height: '100%' }

function CandlestickShellInner(props: CandlestickShellProps) {
	const xDataKey = () => props.xDataKey ?? 'date'
	const animationDuration = () =>
		props.animationDuration ?? DEFAULT_ANIMATION_MS
	const aspectRatio = () => props.aspectRatio ?? '2 / 1'
	const candleGap = () => props.candleGap ?? 0.2

	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	const { interaction, onRender } = useInteractionHandle()
	usePressGuard(hostRef, interaction, false)
	const holdFocus = useKeyboardFocusHold(hostRef, () => interaction.current)

	const fillHeight = () =>
		props.style?.aspectRatio === 'unset' || props.style?.height !== undefined

	const gate = createReadyGate(() => host, animationDuration)
	onSettled(() => {
		gate.arm()
	})

	const size = createResizeBox(() => host)
	const focusedStore = createOverlayStore<number | null>(null)
	const overlay = new HoverOverlay()
	onSettled(() => {
		host?.append(overlay.root)
		return () => {
			overlay.root.remove()
		}
	})

	const uid = `c${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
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
	const innerWidth = () =>
		Math.max(0, size().width - resolvedMargin().left - resolvedMargin().right)

	const bodyWidth = createMemo(() => {
		if (props.candleWidth !== undefined) return props.candleWidth
		const gap = candleGap()
		const slotWidth =
			innerWidth() / Math.max(props.xDomainSlotCount ?? props.data.length, 1)
		return gap > 0.2 && slotWidth > 0 ? slotWidth * (1 - gap) : undefined
	})

	const built = createMemo(() =>
		buildCandlestickDefinition({
			data: props.data,
			xKey: xDataKey(),
			table: props.table,
			margin: resolvedMargin(),
			uid,
			animationDuration: animationDuration(),
			enterTransition: props.enterTransition,
			xDomain: props.xDomain,
			xDomainSlotCount: props.xDomainSlotCount,
			candleWidth: bodyWidth(),
			entrance: !gate.ready(),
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

	const tooltipOptions = createMemo((): TooltipBodyOptions => {
		const tooltipProps = propsFor<BklitTooltipCarrier>(
			props.table,
			'tooltip',
		).at(0)
		return bklitTooltipOptions(tooltipProps, props.data, {
			order: ['close'],
			colors: { close: CLOSE_COLOR },
		})
	})

	createEffect(
		() => [built(), size(), resolvedMargin()] as const,
		([b, s, m]) => {
			const iw = Math.max(0, s.width - m.left - m.right)
			const ih = Math.max(0, s.height - m.top - m.bottom)
			overlay.update(
				b.overlay,
				{
					height: s.height,
					innerWidth: iw,
					innerHeight: ih,
					xDomain: b.plotDomains.x,
					yDomains: { [DEFAULT_Y_AXIS_ID]: b.plotDomains.y },
				},
				m,
			)
		},
	)

	const rowIndex = createMemo(
		() =>
			new Map<unknown, number>(props.data.map((row, i) => [row, i] as const)),
	)

	const pillStaticCss = createMemo(() => {
		const pt = built().pillTicks
		return pt.active
			? (pillTickStaticCss(
					`[data-gc-kit="${uid}"]`,
					pt.times,
					pt.reachPx,
					OWN_PILL_NAMES,
				) ?? '')
			: ''
	})
	const emptyFocusCss = focusEmptyHiddenCss(`[data-gc-kit="${uid}"]`)

	const onFocusChange = (
		point: ChartPoint<Candle, Date, number> | null,
	): void => {
		holdFocus(erase(point))
		const rows = untrack(() => props.data)
		const index = point
			? (untrack(rowIndex).get(point.datum) ?? point.datumIndex ?? -1)
			: -1
		focusedStore.set(index >= 0 ? index : null)
		const row: Candle | undefined = rows[index]
		const key = untrack(xDataKey)
		const time =
			index < 0 || row === undefined ? null : toDate(row[key]).getTime()
		overlay.focus(time, index < 0 || row === undefined ? null : row)
		if (host) {
			const b = untrack(built)
			const pt = b.pillTicks
			syncPillHost(host, pt.times, pt.spanMs, untrack(innerWidth), time)
			writeFocusHost(host, {
				focused: index >= 0,
				hovered: point !== null && index >= 0 && b.hoverFadeOpacity !== null,
				hoverX: point ? String(point.x) : undefined,
			})
		}
	}

	const xAccessor = (row: OHLCDataPoint): Date => toDate(row[untrack(xDataKey)])
	const setHoveredCandleIndex = createFocusRow(
		() => host,
		() => interaction.current,
		(index) => {
			const row = untrack(() => props.data)[index]
			if (!row) return null
			const s = untrack(size)
			const m = untrack(resolvedMargin)
			const iw = Math.max(0, s.width - m.left - m.right)
			const ih = Math.max(0, s.height - m.top - m.bottom)
			const [x0, x1] = untrack(built).plotDomains.x
			const x = timeScale([new Date(x0), new Date(x1)], iw)(xAccessor(row))
			return { x: m.left + x, y: m.top + ih / 2 }
		},
	)
	const createChartState = (): CandlestickChartState => {
		const hoveredCandleIndex = useOverlayStore(focusedStore)
		const innerHeight = () =>
			Math.max(
				0,
				size().height - resolvedMargin().top - resolvedMargin().bottom,
			)
		const xScale = createMemo(() => {
			const [x0, x1] = built().plotDomains.x
			return timeScale([new Date(x0), new Date(x1)], innerWidth())
		})
		const yScale = createMemo(() =>
			valueScale(built().plotDomains.y, innerHeight()),
		)
		const columnWidth = () =>
			innerWidth() / Math.max(props.xDomainSlotCount ?? props.data.length, 1)
		const bandWidth = () => bodyWidth() ?? columnWidth() * (1 - candleGap())
		const tooltipData = createMemo(() =>
			tooltipDataOf({
				index: hoveredCandleIndex(),
				data: props.data,
				lines: [{ dataKey: 'close', stroke: CLOSE_COLOR, strokeWidth: 0 }],
				xScale: xScale(),
				yScales: { [DEFAULT_Y_AXIS_ID]: yScale() },
				yScale: yScale(),
				xAccessor: (row) => toDate(row[xDataKey()]),
			}),
		)
		return {
			data: () => props.data,
			width: () => size().width,
			height: () => size().height,
			innerWidth,
			innerHeight,
			margin: resolvedMargin,
			xScale,
			yScale,
			columnWidth,
			bandWidth,
			xAccessor,
			hoveredCandleIndex,
			hoveredCandle: () => {
				const idx = hoveredCandleIndex()
				return idx === null ? null : (props.data[idx] ?? null)
			},
			tooltipData,
			setHoveredCandleIndex,
			isLoaded: gate.ready,
			host: () => host,
		}
	}

	const hostStyle = () =>
		cssOf({
			width: '100%',
			position: 'relative',
			'--gc-faded': built().fadedOpacity,
			...bklitSurfaceStyle,
			...props.style,
		})
	const look = chartLook()

	return (
		<div
			ref={(el) => {
				host = el
			}}
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="candlestick"
			data-gc-hydrating={hydrating() ? '' : undefined}
			data-slot="chart"
			data-gc-kit={uid}
			{...built().gridAttrs}
			data-gc-legend={props.legendHover ?? undefined}
			style={hostStyle()}
		>
			<style>{`${CANDLE_HOVER_CSS}${pillStaticCss()}${emptyFocusCss}`}</style>
			<ReferenceAreaResources
				table={props.table}
				uid={uid}
				margin={resolvedMargin()}
			/>
			<Chart<Candle, Date, number>
				definition={built().definition}
				idPrefix={uid}
				renderer={renderer()}
				aspectRatio={fillHeight() ? undefined : parseAspectRatio(aspectRatio())}
				style={fillHeight() ? FILL_HOST_STYLE : undefined}
				ariaLabel={props.ariaLabel ?? 'Candlestick chart'}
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
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}

export function CandlestickShell(props: CandlestickShellProps) {
	const replay = createMemo(() => ({ key: props.revealSignature ?? '' }), {
		equals: (a, b) => a.key === b.key,
	})
	return (
		<Show when={replay()} keyed>
			<CandlestickShellInner {...props} />
		</Show>
	)
}
