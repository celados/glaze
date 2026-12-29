// Ported from bklit-tanstack-charts (MIT) migrated/charts/composed/types.ts at 9bdabac.
import type { CartesianLayerProps } from '../cartesian/cartesian-table'
import type { StyleInput } from '../style'
import type { ChartMargin } from '../theme'
import type {
	AreaConfig,
	ChartDatum,
	ChartPhase,
	EnterTransition,
	LineConfig,
} from '../types'
import type { SeriesBarProps } from './series-bar'

export interface ComposedChartProps extends CartesianLayerProps {
	/**
	 * The rows to plot. Each row holds the x value under `xDataKey` and one number per series under that series' `dataKey`.
	 */
	readonly data: readonly ChartDatum[]
	/**
	 * Key of the x value in each row. The value must be a `Date` (or something `new Date()` accepts).
	 * @default "date"
	 */
	readonly xDataKey?: string
	/**
	 * Duration of the entrance in milliseconds. `enterTransition.duration` overrides it.
	 * @default 1100
	 */
	readonly animationDuration?: number
	/**
	 * Space around the plot area in pixels. Missing sides use the default.
	 * @default { top: 40, right: 40, bottom: 40, left: 40 }
	 */
	readonly margin?: Partial<ChartMargin>
	/**
	 * CSS aspect ratio of the chart, as `"width / height"`.
	 * @default "2 / 1"
	 */
	readonly aspectRatio?: string
	/** Extra CSS class name for the chart container. */
	readonly class?: string
	/** Inline styles for the chart container. */
	readonly style?: StyleInput
	/** Called with `"ready"` when the chart mounts. */
	readonly onPhaseChange?: (phase: ChartPhase) => void
	/** Target `SeriesBar` width in px. When unset, bars size to the available space. */
	readonly barSize?: number
	/** Maximum `SeriesBar` width in px. */
	readonly maxBarSize?: number
	/**
	 * Gap between the grouped `SeriesBar` columns in px.
	 * @default 4
	 */
	readonly barGap?: number
	/**
	 * Stack the `SeriesBar` segments in order instead of grouping them.
	 * @default false
	 */
	readonly stacked?: boolean
	/**
	 * Vertical gap between stacked segments in px.
	 * @default 0
	 */
	readonly stackGap?: number
	/**
	 * Overrides the entrance duration (`duration` is in seconds, as in bklit-ui). Springs are treated as the default tween.
	 */
	readonly enterTransition?: EnterTransition
	/** Changing this string replays the entrance animation. */
	readonly revealSignature?: string
	/** Area series painted in order. */
	readonly areas?: readonly AreaConfig[]
	/** Bar series (`SeriesBar`) painted in order. */
	readonly bars?: readonly SeriesBarProps[]
	/** Line series painted in order. */
	readonly lines?: readonly LineConfig[]
	/** Paint, tooltip and legend order of series `dataKey`s. Defaults to `[...areas, ...bars, ...lines]`. */
	readonly seriesOrder?: readonly string[]
	/**
	 * Accessible name of the chart.
	 * @default "Composed chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart, exposed as `aria-description`. */
	readonly ariaDescription?: string
}
