// The cartesian charts' data props and the table they compile to (charts/table.ts). Each prop is
// one config-carrier child of the migration (`<Grid/>`, `<Area/>`, `<XAxis/>`, `<ChartTooltip/>`):
// a single child is `prop?: Props | boolean` (`true` = the child with no props), a repeated
// child is an array. Entries are listed in paint order, the order bklit's docs compose them.
import type { ChartGradientSpec } from '../gradients'
import type { ChildTable } from '../table'
import type {
	TooltipDotProps,
	TooltipIndicatorProps,
} from '../tooltip/tooltip-carriers'
import type {
	AreaConfig,
	BackgroundConfig,
	ChartMarkersProps,
	ChartTooltipProps,
	GridProps,
	LineConfig,
	LineSeriesTerminalMarkerProps,
	MarkerGroupProps,
	PatternAreaConfig,
	ProjectionLineProps,
	SeriesMarkersProps,
	XAxisConfig,
	YAxisConfig,
} from '../types'
import type {
	Band,
	Deadline,
	GuideLayer,
	TrendLine,
	Weekends,
} from './guide-options'
import type {
	ChartBrushProps,
	ReferenceAreaProps,
	SegmentConfig,
} from './layer-types'
import type { ProfitLossLineConfig } from './series'

import { gradientEntries } from '../gradients'
import { tableOf } from '../table'

/** The tooltip, with the dot and crosshair styling of bklit's `TooltipDot` / `TooltipIndicator` children. */
export interface CartesianTooltipProps extends ChartTooltipProps {
	/** Styles the dots drawn on each series at the hovered position (bklit `TooltipDot`). */
	readonly dot?: TooltipDotProps
	/** Styles the vertical crosshair at the hovered position (bklit `TooltipIndicator`). */
	readonly indicator?: TooltipIndicatorProps
}

/** Layers every cartesian chart shares. */
export interface ChartGuideProps {
	/** Shades weekend spans along the category or time axis. */
	readonly weekends?: readonly Weekends[]
	/** Marks dates and optional regions leading up to a deadline. */
	readonly deadlines?: readonly Deadline[]
	/** Draws least-squares fits for numeric columns. */
	readonly trendLines?: readonly TrendLine[]
}

export interface CartesianLayerProps extends ChartGuideProps {
	/** Draws a range between two numeric columns. */
	readonly bands?: readonly Band[]
	/** Grid lines behind the series. `true` draws bklit's default grid. */
	readonly grid?: GridProps | boolean
	/** The x axis tick labels. `true` draws the default axis. */
	readonly xAxis?: XAxisConfig | boolean
	/** The y axis tick labels; an array for several axes. `true` draws the default axis. */
	readonly yAxis?: YAxisConfig | readonly YAxisConfig[] | boolean
	/** The hover and keyboard tooltip: crosshair, series dots, date pill and the floating panel. `true` uses the defaults. */
	readonly tooltip?: CartesianTooltipProps | boolean
	/** A fill behind the plot area: a color, gradient or pattern. */
	readonly background?: BackgroundConfig
	/** Gradients the series reference as `url(#id)`. */
	readonly gradients?: readonly ChartGradientSpec[]
	/** Bands behind (`layer: "below"`, the default) or over the series, bounded by y and x values. */
	readonly referenceAreas?: readonly ReferenceAreaProps[]
	/** A ring on the last data point of a series, the usual anchor of a projection. */
	readonly terminalMarkers?: readonly LineSeriesTerminalMarkerProps[]
	/** Forecast paths drawn after the last data point (build them with `buildProjectionPath`). */
	readonly projectionLines?: readonly ProjectionLineProps[]
	/** Rows of event markers along the top of the plot, hover-clustered by date. */
	readonly chartMarkers?: readonly ChartMarkersProps[]
	/** Event marker groups with their own styling (border, muted, forced open). */
	readonly markerGroups?: readonly MarkerGroupProps[]
	/** Point markers for the series with a given `dataKey` (the same as `showMarkers` and `markers` on the series). */
	readonly seriesMarkers?: readonly SeriesMarkersProps[]
	/** The drag selection: a band and two rules between the pressed and the released x. `true` draws all three with their defaults. */
	readonly segment?: SegmentConfig | boolean
	/** Makes the chart a brush strip: its plot is a draggable range window (see `ChartBrushLayout`). */
	readonly brush?: ChartBrushProps | boolean
	/** Series index a legend hovers: every other series dims, `null` dims nothing. Pair with the `hoveredIndex` / `onHover` of `ChartLegend`. */
	readonly legendHover?: number | null
}

export function guideEntries(
	props: ChartGuideProps & Pick<CartesianLayerProps, 'bands'>,
) {
	const guides: GuideLayer[] = [
		...(props.bands ?? []).map((props) => ({ kind: 'band' as const, props })),
		...(props.weekends ?? []).map((props) => ({
			kind: 'weekends' as const,
			props,
		})),
		...(props.deadlines ?? []).map((props) => ({
			kind: 'deadline' as const,
			props,
		})),
		...(props.trendLines ?? []).map((props) => ({
			kind: 'trendLine' as const,
			props,
		})),
	]
	return guides.map((guide) => ['guide', guide] as const)
}

const one = <T extends object>(value: T | boolean | undefined): T | undefined =>
	value === true
		? ({} as T)
		: value === false || value === undefined
			? undefined
			: value

const many = <T extends object>(
	value: T | readonly T[] | boolean | undefined,
): readonly T[] => {
	if (value === true) return [{} as T]
	if (value === false || value === undefined) return []
	return Array.isArray(value) ? (value as readonly T[]) : [value as T]
}

export type CartesianSeriesEntry =
	| readonly ['area', AreaConfig]
	| readonly ['line', LineConfig]
	| readonly ['profitLossLine', ProfitLossLineConfig]
	| readonly ['patternArea', PatternAreaConfig]

/** The table of a cartesian chart: shared layers around the chart's own series entries. */
export function cartesianTable(
	layers: CartesianLayerProps,
	series: readonly CartesianSeriesEntry[],
): ChildTable {
	const tooltip = one(layers.tooltip)
	const { dot, indicator, ...tooltipProps } = tooltip ?? {}
	const areas = layers.referenceAreas ?? []
	const segment = layers.segment === true ? {} : layers.segment || undefined
	const part = <T extends object>(value: T | boolean | undefined) =>
		segment === undefined
			? undefined
			: value === false
				? undefined
				: one(value ?? true)
	return tableOf([
		...gradientEntries(layers.gradients),
		...guideEntries(layers),
		['background', layers.background],
		['grid', one(layers.grid)],
		...areas
			.filter((a) => a.layer !== 'above')
			.map((a) => ['referenceArea', a] as const),
		...series,
		...areas
			.filter((a) => a.layer === 'above')
			.map((a) => ['referenceArea', a] as const),
		...(layers.terminalMarkers ?? []).map(
			(t) => ['terminalMarker', t] as const,
		),
		...(layers.projectionLines ?? []).map(
			(p) => ['projectionLine', p] as const,
		),
		...(layers.seriesMarkers ?? []).map((m) => ['seriesMarkers', m] as const),
		['xAxis', one(layers.xAxis)],
		...many(layers.yAxis).map((y) => ['yAxis', y] as const),
		['tooltip', tooltip ? tooltipProps : undefined],
		['tooltipDot', tooltip ? dot : undefined],
		['tooltipIndicator', tooltip ? indicator : undefined],
		...(layers.chartMarkers ?? []).map((m) => ['chartMarkers', m] as const),
		...(layers.markerGroups ?? []).map((g) => ['markerGroup', g] as const),
		['segmentBackground', part(segment?.background)],
		['segmentLineFrom', part(segment?.lineFrom)],
		['segmentLineTo', part(segment?.lineTo)],
		['brush', one(layers.brush)],
	])
}
