// The props of RingChart: the migration's RingChartProps without the bklit-ui compatibility no-ops (`animationDuration`), with the `Ring` / `RingCenter` carrier children replaced by data props.
import type { StyleInput } from '../style'
import type {
	RingCenterProps,
	RingData,
	RingEnterTransition,
	RingProps,
} from './model'

export interface RingChartProps {
	/** The rings to draw, from the innermost outwards. Each ring fills `value / maxValue` of its track. */
	readonly data: readonly RingData[]
	/** Chart width and height in pixels. Omit to fill the width of the parent element; the chart stays square. */
	readonly size?: number
	/**
	 * Thickness of each ring in pixels.
	 * @default 12
	 */
	readonly strokeWidth?: number
	/**
	 * Gap between neighbouring rings in pixels.
	 * @default 6
	 */
	readonly ringGap?: number
	/**
	 * Inner radius of the innermost ring in pixels. Also sets the size of the area available to the center.
	 * @default 60
	 */
	readonly baseInnerRadius?: number
	/** Extra class name for the chart container. */
	readonly class?: string
	/** Inline styles for the chart container, merged over the default sizing. */
	readonly style?: StyleInput
	/**
	 * Index of the hovered ring, for controlled hover. Pass `null` for no hover; leave it `undefined` to let the chart manage hover itself.
	 */
	readonly hoveredIndex?: number | null
	/** Called with the index of the hovered or keyboard-focused ring, or `null` when hover ends. */
	readonly onHoverChange?: (index: number | null) => void
	/**
	 * Angle where every ring starts, in radians. The default is 12 o'clock.
	 * @default -Math.PI / 2
	 */
	readonly startAngle?: number
	/**
	 * Angle where a full ring ends, in radians. Together with `startAngle` this sets the sweep; the default is a full circle.
	 * @default (3 * Math.PI) / 2
	 */
	readonly endAngle?: number
	/**
	 * Transition for the entrance, in the shape used by the `motion` library (`type`, `duration` in seconds, `ease`, and spring values). Defaults to a 1.1 second tween on the shared reveal curve.
	 */
	readonly enterTransition?: RingEnterTransition
	/**
	 * Multiplier for the delay between one ring's entrance and the next. `0` starts all rings together.
	 * @default 1
	 */
	readonly enterStaggerScale?: number
	/**
	 * Turns off hover effects and `rings` overrides. Meant for live editors that redraw the geometry while a control is dragged; leave it off otherwise.
	 * @default false
	 */
	readonly geometryScrubbing?: boolean
	/** Per-ring options: `color`, `lineCap` and `animate`, for the ring at each entry's `index`. */
	readonly rings?: readonly RingProps[]
	/** The sum of the ring values in the middle, or the hovered ring's own. `true` draws the default. */
	readonly center?: RingCenterProps | boolean
	/**
	 * Accessible name of the chart.
	 * @default "Ring chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart. */
	readonly ariaDescription?: string
}
