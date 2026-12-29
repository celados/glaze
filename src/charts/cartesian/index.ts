// Public cartesian chart kit (`@celados/glaze/charts/cartesian`): shared shell, table helper,
// plot overlay and reactive state types for time-series area/line compositions.
export { CartesianShell } from './cartesian-chart'
export type {
	CartesianChartState,
	CartesianShellProps,
} from './cartesian-chart'
export { cartesianTable } from './cartesian-table'
export type {
	CartesianLayerProps,
	CartesianSeriesEntry,
	CartesianTooltipProps,
} from './cartesian-table'
export { PlotOverlay } from './focus-layer'
export type { PlotOverlayProps } from './focus-layer'
export type {
	ChartBrushProps,
	ChartBrushSelection,
	ReferenceAreaProps,
	SegmentConfig,
	SegmentLineProps,
} from './layer-types'
export {
	DEFAULT_LOADING_GRID_SHIMMER_STROKE,
	DEFAULT_LOADING_GRID_STROKE,
	DEFAULT_LOADING_STROKE,
	DEFAULT_LOADING_STROKE_OPACITY,
} from './loading'
export type { CartesianLoadingProps } from './loading'
export type { ProfitLossLineConfig, Row } from './series'
export { TimeSeriesShell } from './time-series-chart'
export type { TimeSeriesShellProps } from './time-series-chart'
export type { TimeSeriesChartProps } from './time-series-props'

export type {
	Band,
	BandStroke,
	Weekends,
	Deadline,
	TrendLine,
	GuidePattern,
} from './guide-options'
export type { ChartGuideProps } from './cartesian-table'
