// The props of RadarChart: the migration's RadarChartProps with the `RadarGrid` / `RadarAxis` / `RadarLabels` / `RadarArea` carrier children replaced by data props.
import type { StyleInput } from '../style'
import type { RadarAreaProps } from './area'
import type { RadarAxisProps } from './axis'
import type { RadarGridProps } from './grid'
import type { RadarLabelsProps } from './labels'
import type { RadarData, RadarMetric } from './rows'
import type { RadarEnterTransition } from './transition'

export interface RadarChartProps {
	/**
	 * The series to draw, one polygon each. Every item holds a `values` record keyed by metric `key`; the series index is what an `areas` entry refers to with `index`.
	 */
	readonly data: readonly RadarData[]
	/**
	 * The metrics, one spoke each, in clockwise order from 12 o'clock. A metric's `key` selects its value in every series' `values`, and its `label` is what `labels` prints.
	 */
	readonly metrics: readonly RadarMetric[]
	/** Chart width and height in pixels. Omit to fill the width of the parent element; the chart stays square. */
	readonly size?: number
	/**
	 * Number of concentric grid rings drawn by `grid`. Ring `n` marks `n / levels` of the 0 to 100 value scale.
	 * @default 5
	 */
	readonly levels?: number
	/**
	 * Space in pixels kept free around the chart for the metric labels.
	 * @default 60
	 */
	readonly margin?: number
	/**
	 * Play the entrance animation. Set `false` to draw the chart immediately.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * Total time budget of the entrance animation in milliseconds. Grid, labels and series timings scale with it.
	 * @default 1100
	 */
	readonly enterDurationMs?: number
	/**
	 * Multiplier for the delays between grid rings, labels and series during the entrance. `0` starts everything together.
	 * @default 1
	 */
	readonly staggerScale?: number
	/**
	 * Transition for the series entrance, in the shape used by the `motion` library (`type: "spring"` with spring values, or a tween with `duration` in seconds and `ease`). Defaults to a 1.1 second tween on the shared reveal curve.
	 */
	readonly enterTransition?: RadarEnterTransition
	/**
	 * Changing this string replays the entrance animation.
	 * @default ""
	 */
	readonly motionReplayKey?: string
	/**
	 * Index of the hovered series, for controlled hover. Pass `null` for no hover; leave it `undefined` to let the chart manage hover itself.
	 */
	readonly hoveredIndex?: number | null
	/** Called with the index of the hovered or keyboard-focused series, or `null` when hover ends. */
	readonly onHoverChange?: (index: number | null) => void
	/** Extra class name for the chart container. */
	readonly class?: string
	/** Inline styles for the chart container, merged over the default sizing. */
	readonly style?: StyleInput
	/** The concentric grid rings (the spider web) and, by default, their value labels. `true` draws the defaults; leave it out for a chart without a grid. */
	readonly grid?: RadarGridProps | boolean
	/** One spoke from the centre to each metric. `true` draws the defaults. */
	readonly axis?: RadarAxisProps | boolean
	/** Each metric's `label` around the outside of the chart. `true` draws the defaults. */
	readonly labels?: RadarLabelsProps | boolean
	/** One entry per series to draw as a filled polygon, with `index` pointing at that item of `data`. Entries with an index outside the array are ignored. */
	readonly areas?: readonly RadarAreaProps[]
	/**
	 * Accessible name of the chart.
	 * @default "Radar chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart. */
	readonly ariaDescription?: string
}
