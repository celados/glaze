// Ported from bklit-tanstack-charts (MIT) migrated/charts/composed/series-bar.ts at 9bdabac.
// SeriesBar layer prop type for ComposedChart.

export interface SeriesBarProps {
	/** Key of the data field that holds the bar heights. */
	readonly dataKey: string
	/**
	 * Fill color of the bars.
	 * @default "var(--chart-line-primary)"
	 */
	readonly fill?: string
	/** Color of the tooltip dot, for when `fill` is a gradient or pattern. Defaults to `fill`. */
	readonly stroke?: string
	/**
	 * Corner radius of the bars in px.
	 * @default 0
	 */
	readonly radius?: number
	/**
	 * Grow the bars from the baseline on entrance.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * Opacity of the bars that are not hovered while another x position is focused.
	 * @default 0.3
	 */
	readonly fadedOpacity?: number
}
