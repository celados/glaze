// Props of the cartesian layers that are neither a series nor an axis: the data-prop forms of bklit's ReferenceArea, SegmentBackground / SegmentLineFrom / SegmentLineTo
// and ChartBrush children (ported from bklit-tanstack-charts, MIT, migrated/charts at 9bdabac).
import type { ReferencePatternProps } from './reference-pattern'

/** A horizontal and/or vertical band behind or over the series, bounded by `y1`/`y2` and `x1`/`x2` (an unset bound runs to the plot edge). */
export interface ReferenceAreaProps extends ReferencePatternProps {
	/** Where the band starts on the x axis. Unset: the left edge. */
	readonly x1?: Date | number
	/** Where the band ends on the x axis. Unset: the right edge. */
	readonly x2?: Date | number
	/** Lower bound on the y axis. Unset: the bottom edge. */
	readonly y1?: number
	/** Upper bound on the y axis. Unset: the top edge. */
	readonly y2?: number
	/** Fill color. A `pattern` replaces it. */
	readonly fill?: string
	/**
	 * Fill opacity.
	 * @default 1
	 */
	readonly fillOpacity?: number
	/**
	 * Edge color.
	 * @default "var(--chart-foreground-muted)"
	 */
	readonly stroke?: string
	/**
	 * Edge width in px.
	 * @default 1
	 */
	readonly strokeWidth?: number
	/**
	 * `"dashed"` or `"solid"` edges.
	 * @default "dashed"
	 */
	readonly strokeStyle?: 'solid' | 'dashed'
	/**
	 * Dash pattern of dashed edges.
	 * @default "4,4"
	 */
	readonly strokeDasharray?: string
	/**
	 * Fade the edges toward the left and right ends.
	 * @default true
	 */
	readonly fadeEdges?: boolean
	/** Draw small markers where the band meets the y axis. */
	readonly showMarkers?: boolean
	/** Color of those markers. */
	readonly markerColor?: string
	/** Size of those markers in px. */
	readonly markerSize?: number
	/**
	 * Id of the y scale the bounds are on.
	 * @default "left"
	 */
	readonly yAxisId?: string | number
	/**
	 * Paint the band `"below"` the series or `"above"` them.
	 * @default "below"
	 */
	readonly layer?: 'below' | 'above'
}

/** One edge rule of the segment (the drag selection). */
export interface SegmentLineProps {
	/**
	 * Rule color.
	 * @default "var(--chart-segment-line)"
	 */
	readonly stroke?: string
	/**
	 * Rule width in px.
	 * @default 1
	 */
	readonly strokeWidth?: number
	/**
	 * `"dashed"`, `"solid"`, or `"gradient"` (fades out over its top and bottom 10%).
	 * @default "dashed"
	 */
	readonly variant?: 'dashed' | 'solid' | 'gradient'
}

/** The drag selection of a time-series chart: dragging across the plot selects a range, drawn as a band between two rules. Each part is on by default; `false` drops it. */
export interface SegmentConfig {
	/** The band between the rules. `fill` sets its color (default `var(--chart-segment-background)`). */
	readonly background?: { readonly fill?: string } | boolean
	/** The rule at the start of the selection. */
	readonly lineFrom?: SegmentLineProps | boolean
	/** The rule at the end of the selection. */
	readonly lineTo?: SegmentLineProps | boolean
}

/** A brushed time range. */
export interface ChartBrushSelection {
	/** Start of the range. */
	readonly start: Date
	/** End of the range. */
	readonly end: Date
}

/** Props of the range selector (the brush strip): a small chart whose plot is a draggable window. */
export interface ChartBrushProps {
	/**
	 * Blur applied to the dimmed area outside the window, in px (clamped to 0-5).
	 * @default 1.5
	 */
	readonly blurPx?: number
	/**
	 * Fade the dimmed area out toward the outer edges of the strip.
	 * @default true
	 */
	readonly fadeOuterEdges?: boolean
	/**
	 * Called while the window is dragged or resized, with the selected range, or `null` when the selection collapses to nothing (which resets to the full range). Escape cancels a drag and reports the previous range. The range is widened by about 2 px per side so a full drag covers the end points.
	 */
	readonly onSelectionChange?: (selection: ChartBrushSelection | null) => void
	/** Window shown on mount, for example the first half of the range. Changing it later does not move the window; it resets when the chart's data changes. */
	readonly initialSelection?: ChartBrushSelection | null
	/** Styles the brushed window; `color` is the color of its hatch. */
	readonly selectionPattern?: { readonly color?: string }
}
