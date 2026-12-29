// The props of LiveLineChart: the migration's LiveLineChartProps with the `LiveLine` / `LiveXAxis` / `LiveYAxis` / `ChartTooltip` carrier children replaced by data props.
import type { StyleInput } from '../style'
import type { ChartMargin } from '../theme'
import type { ChartTooltipProps } from '../types'
import type {
	LiveLineConfig,
	LiveXAxisConfig,
	LiveYAxisConfig,
} from './carriers'

export interface LiveLinePoint {
	/** Time of the sample in Unix seconds. */
	readonly time: number
	/** Value of the sample. */
	readonly value: number
}

export interface LiveLineChartProps {
	/** The streaming samples, oldest first. Append new points as they arrive. */
	readonly data: readonly LiveLinePoint[]
	/** The latest value. The chart eases its display toward it. */
	readonly value: number
	/**
	 * Key used for the value field.
	 * @default "value"
	 */
	readonly dataKey?: string
	/**
	 * Visible time window in seconds.
	 * @default 30
	 */
	readonly window?: number
	/**
	 * Number of x axis labels; also sizes the leading offset.
	 * @default 5
	 */
	readonly numXTicks?: number
	/**
	 * Leading offset in x tick units. `0` puts "now" at the right edge.
	 * @default 0
	 */
	readonly nowOffsetUnits?: number
	/**
	 * Use a tight y range around the data instead of the default padded one.
	 * @default false
	 */
	readonly exaggerate?: boolean
	/**
	 * How fast the displayed value and y range ease toward their targets (0 to 1).
	 * @default 0.08
	 */
	readonly lerpSpeed?: number
	/**
	 * Space around the plot area in pixels. Missing sides use the default.
	 * @default { top: 24, right: 16, bottom: 32, left: 16 }
	 */
	readonly margin?: Partial<ChartMargin>
	/**
	 * Freeze the scrolling.
	 * @default false
	 */
	readonly paused?: boolean
	/** The scrolling live line, gradient fill, pulsing dot and value badge. `true` draws the default line. */
	readonly line?: LiveLineConfig | boolean
	/** Rolling time labels along the bottom and the hover time pill. `true` draws the default axis. */
	readonly xAxis?: LiveXAxisConfig | boolean
	/** Animated value labels beside the plot. `true` draws the default axis. */
	readonly yAxis?: LiveYAxisConfig | boolean
	/** Crosshair, marker dot and floating tooltip panel on hover. `true` uses the defaults. */
	readonly tooltip?: ChartTooltipProps | boolean
	/** Extra CSS class name for the chart container. */
	readonly class?: string
	/** Inline styles for the chart container. Set `height` to size the chart. */
	readonly style?: StyleInput
	/**
	 * Accessible name of the chart.
	 * @default "Live line chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart, exposed as `aria-description`. */
	readonly ariaDescription?: string
}
