// Data props -> ChildTable for BarChart. Each carrier child of the migration (`Bar`, `BarSquares`,
// `BarColumnTrack`, `BarDepth*`, `Grid`, `BarXAxis`, `BarYAxis`, `ChartTooltip`) becomes a prop of the same type.
import type { TooltipBoxMotionProps } from '../../motion/chart/tooltip/box-motion'
import type { ChartGuideProps } from '../cartesian/cartesian-table'
import type { GridGuideProps } from '../cartesian/grid-guides'
import type { ChartGradientSpec } from '../gradients'
import type { ChildTable } from '../table'
import type {
	TooltipDotProps,
	TooltipIndicatorProps,
} from '../tooltip/tooltip-carriers'
import type {
	BarColumnTrackProps,
	BarDepthBackProps,
	BarDepthFrontProps,
	BarDepthProviderProps,
	BarProps,
	BarPulseProps,
	BarSquaresProps,
	BarXAxisProps,
	BarYAxisProps,
} from './carriers'

import { guideEntries } from '../cartesian/cartesian-table'
import { gradientEntries } from '../gradients'
import { tableOf } from '../table'

/** The tooltip, with the dot and crosshair styling of bklit's `TooltipDot` / `TooltipIndicator` children. */
export interface BarTooltipProps extends TooltipBoxMotionProps {
	readonly dotVariant?: 'dot' | 'ring'
	readonly dotSize?: number
	readonly dotScale?: number
	readonly dotRadiusFraction?: number
	readonly dotStrokeWidth?: number
	readonly dotColor?: unknown
	readonly showCrosshair?: boolean
	readonly showDots?: boolean
	/** Styles the dots drawn on each bar at the hovered position (bklit `TooltipDot`). */
	readonly dot?: TooltipDotProps
	/** Styles the crosshair at the hovered position (bklit `TooltipIndicator`). */
	readonly indicator?: TooltipIndicatorProps
}

/** 3D depth layers around vertical bars (`BarDepthProvider` + `BarDepthBack` / `BarDepthFront` / `BarPulse`). */
export interface BarDepthProps extends BarDepthProviderProps {
	/** 3D side and top faces drawn behind the bar front face. */
	readonly back?: readonly BarDepthBackProps[]
	/** Glass highlight faces drawn over the bar front face. */
	readonly front?: readonly BarDepthFrontProps[]
	/** Pulsing highlight wave on one bar (the last by default). */
	readonly pulse?: readonly BarPulseProps[]
}

/** Layers a `BarChart` accepts as data props. */
export interface BarLayerProps extends ChartGuideProps {
	/** Standard bar series, painted in order. */
	readonly bars?: readonly BarProps[]
	/** Stacked-square bar series, painted in order after `bars`. */
	readonly barSquares?: readonly BarSquaresProps[]
	/** Faint track of squares behind each bar column. `true` draws the default track. */
	readonly columnTrack?: BarColumnTrackProps | boolean
	/** 3D depth effect (side faces, lid, glass front, optional pulse wave). */
	readonly depth?: BarDepthProps
	/** Grid lines behind the bars. `true` draws bklit's default grid. */
	readonly grid?: GridGuideProps | boolean
	/** The category axis (vertical bars). `true` draws the default axis. */
	readonly xAxis?: BarXAxisProps | boolean
	/** The value axis (vertical) or category axis (horizontal). `true` draws the default axis. */
	readonly yAxis?: BarYAxisProps | boolean
	/** Hover and keyboard tooltip: rule, bar dots, category pill and floating panel. `true` uses the defaults. */
	readonly tooltip?: BarTooltipProps | boolean
	/** Gradients the bars reference as `url(#id)`. */
	readonly gradients?: readonly ChartGradientSpec[]
}

const one = <T extends object>(value: T | boolean | undefined): T | undefined =>
	value === true
		? ({} as T)
		: value === false || value === undefined
			? undefined
			: value

export function barTable(layers: BarLayerProps): ChildTable {
	const tooltip = one(layers.tooltip)
	const { dot, indicator, ...tooltipProps } = tooltip ?? {}
	const depth = layers.depth
	const depthProvider: BarDepthProviderProps | undefined = depth
		? {
				segmentsAccessor: depth.segmentsAccessor,
				groundShadow: depth.groundShadow,
				minBarHeight: depth.minBarHeight,
			}
		: undefined
	return tableOf([
		...gradientEntries(layers.gradients),
		...guideEntries(layers),
		['grid', one(layers.grid)],
		['barColumnTrack', one(layers.columnTrack)],
		['barDepthProvider', depthProvider],
		...(depth?.back ?? []).map((b) => ['barDepthBack', b] as const),
		...(layers.bars ?? []).map((b) => ['bar', b] as const),
		...(layers.barSquares ?? []).map((s) => ['barSquares', s] as const),
		...(depth?.front ?? []).map((f) => ['barDepthFront', f] as const),
		...(depth?.pulse ?? []).map((p) => ['barPulse', p] as const),
		['barXAxis', one(layers.xAxis)],
		['barYAxis', one(layers.yAxis)],
		['tooltip', tooltip ? tooltipProps : undefined],
		['tooltipDot', tooltip ? dot : undefined],
		['tooltipIndicator', tooltip ? indicator : undefined],
	])
}
