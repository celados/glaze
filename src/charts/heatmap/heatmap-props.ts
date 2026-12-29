// The props of HeatmapChart and its data-prop layers: replaces the migration's config-carrier children (`HeatmapCells`, `HeatmapXAxis`, `HeatmapYAxis`, `HeatmapTooltip`, `HeatmapSeparator`).
import type { StyleInput } from '../style'
import type { HeatmapLevelColors, HeatmapLevelStyles } from './colors'
import type { HeatmapColumn } from './columns'
import type { HeatmapLayout, HeatmapMargin, HeatmapStatus } from './context'
import type {
	HeatmapWeekStartDay,
	HeatmapYAxisLabelFormat,
	HeatmapYAxisTickFilter,
} from './day-labels'
import type { HeatmapEnterTransition } from './motion'
import type {
	HeatmapSeparatorGradient,
	HeatmapSeparatorGroupBy,
	HeatmapSeparatorParsedConfig,
	HeatmapSeparatorStrokeStyle,
} from './separators'

/** Cell layer configuration (replaces `<HeatmapCells />`). */
export interface HeatmapCellsProps {
	/**
	 * Corner radius of each cell in pixels.
	 * @default 2
	 */
	readonly cornerRadius?: number
	/** Overrides the chart color scale for the cells. Receives a count and returns a CSS color. */
	readonly colorScale?: (count: number | null | undefined) => string
	/**
	 * Opacity of the cells that are not highlighted while hovering a cell or a legend level.
	 * @default 0.3
	 */
	readonly inactiveOpacity?: number
	/**
	 * Scale of the cells that are not highlighted while hovering.
	 * @default 1
	 */
	readonly inactiveScale?: number
	/**
	 * Scale of the highlighted cell while hovering.
	 * @default 1
	 */
	readonly activeScale?: number
	/**
	 * Opacity per display row (row `0` is the top row after `weekStartDay` rotation). A single number applies to every row; an array gives one value per row. Pass the same value to `yAxis` to keep labels aligned.
	 * @default 1
	 */
	readonly rowOpacity?: number | readonly number[]
	/**
	 * Enables pointer hover, dimming, tooltip and keyboard focus on the cells.
	 * @default true
	 */
	readonly interactive?: boolean
	/**
	 * Hides the out-of-range cells at the start and end of the grid (GitHub style).
	 * @default true
	 */
	readonly hideGhostCells?: boolean
	/** Accessible name of the chart. `HeatmapChart` `ariaLabel` takes precedence. */
	readonly ariaLabel?: string
	/** Accessible description of the chart. `HeatmapChart` `ariaDescription` takes precedence. */
	readonly ariaDescription?: string
}

/** Weekday Y-axis configuration (replaces `<HeatmapYAxis />`). */
export interface HeatmapYAxisProps {
	/**
	 * Which rows get a weekday label: every row, odd rows (Mon, Wed, Fri with a Sunday start) or even rows.
	 * @default "odd"
	 */
	readonly tickFilter?: HeatmapYAxisTickFilter
	/**
	 * `"full"` shows the abbreviated weekday (Mon); `"initial"` shows its first letter (M).
	 * @default "full"
	 */
	readonly labelFormat?: HeatmapYAxisLabelFormat
	/** Opacity per display row for the labels. Pass the same value as `cells` so faded rows and their labels stay aligned. */
	readonly rowOpacity?: number | readonly number[]
}

/** Hover and keyboard tooltip configuration (replaces `<HeatmapTooltip />`). */
export interface HeatmapTooltipProps {
	/**
	 * Custom text for the contribution line of the tooltip. Receives the count and the cell date.
	 * @default `N contribution(s)`
	 */
	readonly formatLabel?: (count: number, date: Readonly<Date>) => string
	/** Additional class name for the tooltip panel. */
	readonly class?: string
	/** Inline styles for the tooltip panel. */
	readonly panelStyle?: StyleInput
	/** Background of the tooltip panel (a CSS color or variable). */
	readonly backgroundColor?: string
	/**
	 * Shows and hides the tooltip without enter or exit motion; the hide is still held for `hideDelay`.
	 * @default false
	 */
	readonly instant?: boolean
	/**
	 * Delay in milliseconds before the tooltip first appears. Moving between cells updates it immediately.
	 * @default 0
	 */
	readonly showDelay?: number
	/**
	 * Hold in milliseconds after the pointer leaves a cell before the tooltip hides. Reduces flicker between adjacent cells.
	 * @default 120
	 */
	readonly hideDelay?: number
}

/** Column-group separator configuration (replaces `<HeatmapSeparator />`). */
export interface HeatmapSeparatorProps {
	/** Inserts a separator before every Nth column when `groupBy` is `"every"`. */
	readonly every?: number
	/**
	 * Groups columns by a fixed interval (`"every"`) or by calendar quarter (`"quarter"`).
	 * @default "every"
	 */
	readonly groupBy?: HeatmapSeparatorGroupBy
	/**
	 * Extra horizontal gap between column groups in pixels.
	 * @default 0
	 */
	readonly spacing?: number
	/**
	 * Inset of the line from the bottom of the plot in pixels.
	 * @default 0
	 */
	readonly paddingY?: number
	/**
	 * Distance from the container top to the start of the line in pixels. Use it to align the line with the month labels.
	 * @default the top of the plot
	 */
	readonly startOffset?: number
	/**
	 * Distance below the top of the line at which quarter labels sit; `0` aligns them with the line top.
	 * @default 0
	 */
	readonly labelOffset?: number
	/**
	 * Draws a label at the start of each quarter group.
	 * @default false
	 */
	readonly showLabels?: boolean
	/**
	 * Formats the quarter labels. Receives the quarter (1 to 4) and the start date of the group.
	 * @default `Q{n}`
	 */
	readonly labelFormat?: (quarter: number, startDate: Readonly<Date>) => string
	/**
	 * Solid or dashed line.
	 * @default "solid"
	 */
	readonly strokeStyle?: HeatmapSeparatorStrokeStyle
	/**
	 * Dash pattern used when `strokeStyle` is `"dashed"`.
	 * @default "4,4"
	 */
	readonly strokeDasharray?: string
	/**
	 * Line color, used when `gradient` is omitted.
	 * @default "var(--gc-border)"
	 */
	readonly stroke?: string
	/** Vertical gradient along each line, for fading the ends. Omit for a flat stroke. */
	readonly gradient?: Readonly<HeatmapSeparatorGradient>
	/**
	 * Line width in pixels.
	 * @default 1
	 */
	readonly strokeWidth?: number
	/**
	 * Opacity multiplier for a solid stroke or for the gradient stops.
	 * @default 1
	 */
	readonly strokeOpacity?: number
}

/** Props of `HeatmapChart`. */
export interface HeatmapChartProps {
	/** Column data: one entry per week (or category) with the row bins inside. */
	readonly data: HeatmapColumn[]
	/** Visible time range. Only week columns that overlap the domain are drawn. */
	readonly xDomain?: [Date, Date]
	/**
	 * `"fluid"`: the width drives square cells and the chart height hugs the grid (GitHub style). `"fill"`: cells expand to fill the parent.
	 * @default "fluid"
	 */
	readonly layout?: HeatmapLayout
	/**
	 * Chart margins in pixels. Omitted sides keep their default.
	 * @default { top: 28, right: 16, bottom: 0, left: 40 }
	 */
	readonly margin?: Readonly<Partial<HeatmapMargin>>
	/**
	 * Fixed cell size in pixels. When `0`, cells are square and sized to fit the available width.
	 * @default 0
	 */
	readonly binSize?: number
	/**
	 * Gap between cells in pixels.
	 * @default 2
	 */
	readonly gap?: number
	/** Replaces the default level color scale. Receives a count and returns a CSS color. */
	readonly colorScale?: (count: number | null | undefined) => string
	/**
	 * Colors for the five levels of the Less to More scale (empty plus four activity levels).
	 * @default the `--chart-scale-01` to `--chart-scale-05` CSS variables
	 */
	readonly levelColors?: HeatmapLevelColors
	/** Per-level fill styles (color and optional pattern). Takes precedence over `levelColors`. */
	readonly levelStyles?: HeatmapLevelStyles
	/** CSS aspect ratio of the outer container, for example `"2 / 1"`. Omit to fill the parent. */
	readonly aspectRatio?: string
	/** Additional class name for the chart container. */
	readonly class?: string
	/**
	 * Data status. `"loading"` draws the shimmering skeleton cells.
	 * @default "ready"
	 */
	readonly status?: HeatmapStatus
	/** Centered label shown while `status` is `"loading"`. */
	readonly loadingLabel?: string
	/**
	 * Enter animation duration in milliseconds. `0` disables the cell entrance.
	 * @default 1600
	 */
	readonly animationDuration?: number
	/**
	 * Enter transition. `duration` is in seconds and `ease` a cubic-bezier tuple.
	 * @default { type: "tween", duration: 1.6, ease: [0.85, 0, 0.916, 0.282] }
	 */
	readonly enterTransition?: HeatmapEnterTransition
	/**
	 * Changing this string replays the enter animation.
	 * @default ""
	 */
	readonly revealSignature?: string
	/**
	 * Scales the wave stagger between cells (`1` is the default pacing).
	 * @default 1
	 */
	readonly enterStaggerScale?: number
	/**
	 * Plays the enter fade-in and the loading shimmer. Set to `false` for no motion.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * Chart opacity while loading.
	 * @default 1
	 */
	readonly loadingOpacity?: number
	/**
	 * Shows the shimmering skeleton cells while loading.
	 * @default true
	 */
	readonly showLoadingCells?: boolean
	/**
	 * Highest opacity (0 to 1) the loading cells animate toward.
	 * @default 0.85
	 */
	readonly loadingCellMaxOpacity?: number
	/**
	 * Share of cells (0 to 1) that take part in the loading shimmer.
	 * @default 1
	 */
	readonly loadingCellRandomness?: number
	/** Inserts horizontal gaps between groups of columns. `separator` overrides it. */
	readonly columnSeparators?: HeatmapSeparatorParsedConfig
	/**
	 * First row of the grid: `0` is Sunday (GitHub default), `1` Monday, and so on. Rotates the rows for display without reshaping your data.
	 * @default 0
	 */
	readonly weekStartDay?: HeatmapWeekStartDay
	/**
	 * Cell grid configuration (`cornerRadius`, `inactiveOpacity`, `inactiveScale`, `activeScale`, `rowOpacity`, `interactive`, `hideGhostCells`). `true` draws the defaults; `false` hides the cells.
	 * @default true
	 */
	readonly cells?: HeatmapCellsProps | boolean
	/** Show month labels above the grid. */
	readonly xAxis?: boolean
	/** Show weekday labels left of the grid; `true` draws the defaults. */
	readonly yAxis?: HeatmapYAxisProps | boolean
	/** Enable the hover and keyboard tooltip; `true` draws the defaults. */
	readonly tooltip?: HeatmapTooltipProps | boolean
	/** Draw vertical separators between column groups, with optional quarter labels. */
	readonly separator?: HeatmapSeparatorProps | boolean
	/**
	 * Accessible name of the chart.
	 * @default "Heatmap chart"
	 */
	readonly ariaLabel?: string
	/** Accessible description of the chart. Falls back to `cells.ariaDescription`. */
	readonly ariaDescription?: string
}

/** Props of `HeatmapChartLoading`. */
export interface HeatmapChartLoadingProps {
	/** Target column data. Only its shape is used to size the skeleton grid; counts are zeroed. */
	readonly data: HeatmapColumn[]
	/** Visible time range. Only week columns that overlap the domain are drawn. */
	readonly xDomain?: [Date, Date]
	/**
	 * Chart margins in pixels. Omitted sides keep their default.
	 * @default { top: 28, right: 16, bottom: 0, left: 40 }
	 */
	readonly margin?: Readonly<Partial<HeatmapMargin>>
	/**
	 * Gap between cells in pixels.
	 * @default 2
	 */
	readonly gap?: number
	/**
	 * Corner radius of each cell in pixels.
	 * @default 2
	 */
	readonly cornerRadius?: number
	/**
	 * Centered shimmer label.
	 * @default "Loading"
	 */
	readonly label?: string
	/**
	 * Additional class name for the container.
	 * @default ""
	 */
	readonly class?: string
}
