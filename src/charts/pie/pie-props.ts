// The props of PieChart: the migration's PieChartProps without the bklit-ui compatibility no-ops, with the `PieSlice` / `PieCenter` carrier children and the pattern and gradient definitions replaced by data props.
import type { ChartGradientSpec } from '../gradients'
import type { StyleInput } from '../style'
import type {
	PieCenterProps,
	PieData,
	PieEnterTransition,
	PieSliceProps,
} from './model'

export interface PieChartProps {
	/**
	 * The slices to draw, in order. Each item's `value` sets its share of the total, and its `label` is shown in the centre while the slice is hovered.
	 */
	readonly data: readonly PieData[]
	/** Chart width and height in pixels. Omit to fill the width of the parent element; the chart stays square. */
	readonly size?: number
	/**
	 * Inner radius in pixels. `0` draws a solid pie; a positive value draws a donut and leaves room for `center`.
	 * @default 0
	 */
	readonly innerRadius?: number
	/**
	 * Gap between neighbouring slices, in radians.
	 * @default 0
	 */
	readonly padAngle?: number
	/**
	 * Corner radius of each slice, in pixels.
	 * @default 0
	 */
	readonly cornerRadius?: number
	/**
	 * Angle where the first slice starts, in radians. `0` is 3 o'clock and the default is 12 o'clock.
	 * @default -Math.PI / 2
	 */
	readonly startAngle?: number
	/**
	 * Angle where the last slice ends, in radians. Together with `startAngle` this sets the sweep; the default is a full circle.
	 * @default (3 * Math.PI) / 2
	 */
	readonly endAngle?: number
	/** Extra class name for the chart container. */
	readonly class?: string
	/** Inline styles for the chart container, merged over the default sizing. */
	readonly style?: StyleInput
	/**
	 * Index of the hovered slice, for controlled hover. Pass `null` for no hover; leave it `undefined` to let the chart manage hover itself.
	 */
	readonly hoveredIndex?: number | null
	/** Called with the index of the hovered or keyboard-focused slice, or `null` when hover ends. */
	readonly onHoverChange?: (index: number | null) => void
	/**
	 * Distance in pixels a hovered slice moves out (or grows by). The pie also reserves this much padding around its edge so a hovered slice is never clipped. A `slices` entry can override it for its own slice.
	 * @default 10
	 */
	readonly hoverOffset?: number
	/** Per-slice options: `hoverEffect`, `hoverOffset`, `fill` and `animate`, for the slice at each entry's `index`. */
	readonly slices?: readonly PieSliceProps[]
	/** The value and label in the hole of a donut: the total, or the hovered slice's own. `true` draws the default. Needs a positive `innerRadius`. */
	readonly center?: PieCenterProps | boolean
	/** Gradients a slice's `fill` references as `url(#id)`. */
	readonly gradients?: readonly ChartGradientSpec[]
	/**
	 * Transition for the slice entrance sweep, in the shape used by the `motion` library (`type`, `duration` in seconds, `ease`, and spring values). Defaults to a 1.1 second tween on the shared reveal curve.
	 */
	readonly enterTransition?: PieEnterTransition
	/**
	 * Multiplier for the delay between one slice's entrance and the next. `0` starts all slices together.
	 * @default 1
	 */
	readonly enterStaggerScale?: number
	/**
	 * Turns off hover effects, `slices` overrides and the hover readout in the center. Meant for live editors that redraw the geometry while a control is dragged; leave it off otherwise.
	 * @default false
	 */
	readonly geometryScrubbing?: boolean
	/**
	 * Accessible name of the chart.
	 * @default "Pie chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart. */
	readonly ariaDescription?: string
}
