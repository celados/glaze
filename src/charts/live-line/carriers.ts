// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/carriers.ts at 9bdabac.
// Config types for the LiveLineChart data props (`line`, `xAxis`, `yAxis`).

export interface MomentumColors {
	/** Color while the value is rising. */
	readonly up: string
	/** Color while the value is falling. */
	readonly down: string
	/** Color while the value is steady. */
	readonly flat: string
}

export interface LiveLineConfig {
	/**
	 * Key of the data field that holds the y values. Defaults to the chart's `dataKey`.
	 * @default "value"
	 */
	readonly dataKey?: string
	/**
	 * Stroke color of the line.
	 * @default "var(--chart-line-primary)"
	 */
	readonly stroke?: string
	/**
	 * Stroke width of the line in px.
	 * @default 2
	 */
	readonly strokeWidth?: number
	/**
	 * Show the gradient fill under the line.
	 * @default true
	 */
	readonly fill?: boolean
	/**
	 * Show the pulsing live dot at the right edge.
	 * @default true
	 */
	readonly pulse?: boolean
	/**
	 * Radius of the live dot in px.
	 * @default 4
	 */
	readonly dotSize?: number
	/**
	 * Show the value badge at the live tip.
	 * @default true
	 */
	readonly badge?: boolean
	/** Formats a value for the badge, the tooltip and the y axis labels. Defaults to two decimals. */
	readonly formatValue?: (value: number) => string
	/** Colors the line, fill and dot by momentum direction. Overrides `stroke` for the line. */
	readonly momentumColors?: MomentumColors
}

export interface LiveXAxisConfig {
	/** Number of time labels. Defaults to the chart's `numXTicks`. */
	readonly numTicks?: number
	/** Formats a time (in milliseconds since the epoch) into its label. Defaults to `HH:MM:SS`. */
	readonly formatTime?: (time: number) => string
}

export interface LiveYAxisConfig {
	/**
	 * Minimum gap in px between labels.
	 * @default 36
	 */
	readonly minGap?: number
	/**
	 * Side of the plot the labels sit on.
	 * @default "left"
	 */
	readonly position?: 'left' | 'right'
	/** Formats a tick value into its label. Defaults to the `LiveLine` `formatValue`. */
	readonly formatValue?: (value: number) => string
	/**
	 * Allow fractional tick values.
	 * @default true
	 */
	readonly allowDecimals?: boolean
}
