// Public chart composition kit (`@celados/glaze/charts/kit`): explicit named exports of
// role table helpers, styles, theme/surface helpers, palette, gradient specs/builders,
// formatters, scales, projection path builder, PlotOverlay and shared chart config types.

// Plot-space overlay and shared overlay state types.
export { PlotOverlay } from './cartesian/focus-layer'
export type { PlotOverlayProps } from './cartesian/focus-layer'
export { chartCssVars } from './cartesian/context-types'
export type {
	ChartLineConfig,
	ReferenceAreaConfig,
	TooltipData,
} from './cartesian/context-types'
export type { GridGuideProps } from './cartesian/grid-guide-props'

// Lifecycle and tooltip motion types exposed by family barrels.
export type {
	ChartPhase,
	ChartStatus,
	EnterTransition,
	LineLoadingPulseMode,
	LoadingStyle,
	Transition,
} from '../motion/chart/phase'
export type { TooltipBoxMotionProps } from './tooltip/box-motion-props'

// Formatters.
export { intFmt, shortDateFmt, weekdayDateFmt } from './format'

// Gradient specs and table/definition builders.
export { gradientEntries, userGradients } from './gradients'
export type {
	ChartGradientSpec,
	GradientPresetName,
	LinearGradientProps,
	RadialGradientProps,
} from './gradients'

// Loading skeleton data helper.
export { generateChartSkeletonData } from './loading/skeleton-data'
export type { GenerateChartSkeletonDataOptions } from './loading/skeleton-data'

// Palette and pattern preset types.
export { CHART_PALETTE } from './palette'
export type {
	PatternPresetId,
	PatternPresetOptions,
} from './pattern/pattern-preset-helpers'

// Forecast projection path builder.
export { buildProjectionPath } from './projection-utils'
export type {
	BuildProjectionPathOptions,
	ProjectionAutoMethod,
	ProjectionMode,
	ProjectionPathDensity,
} from './projection-utils'

// Lightweight linear and time scales.
export { scaleLinear, scaleTime, scaleUtc } from './scales'

// Inline style conversion.
export { cssOf } from './style'
export type { StyleInput } from './style'

// Role table helpers.
export { declaredBefore, joinClasses, propsFor, tableOf } from './table'
export type { ChildTable } from './table'

// Theme, surface and layout helpers.
export {
	bklitSurfaceStyle,
	bklitTheme,
	DEFAULT_MARGIN,
	parseAspectRatio,
} from './theme'
export type { ChartMargin } from './theme'

// Tooltip carrier types exposed by family barrels.
export type { BklitTooltipCarrier } from './tooltip/tooltip-carrier'
export type {
	TooltipDotProps,
	TooltipIndicatorProps,
} from './tooltip/tooltip-carriers'

// Shared chart layer and series config types.
export type {
	AreaConfig,
	BackgroundConfig,
	ChartDatum,
	ChartMarker,
	ChartMarkersProps,
	ChartSelection,
	ChartTooltipProps,
	GridProps,
	IndicatorFadeEdges,
	IndicatorWidth,
	LineConfig,
	LineSeriesTerminalMarkerProps,
	MarkerGroupProps,
	PatternAreaConfig,
	ProjectionLineProps,
	ProjectionPoint,
	ProjectionStrokeStyle,
	SeriesMarkersProps,
	SeriesPointMarkerStyle,
	SpringConfig,
	XAxisConfig,
	YAxisConfig,
} from './types'
