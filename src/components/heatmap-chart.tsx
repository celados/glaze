// bklit's HeatmapChart (ported from bklit-tanstack-charts, MIT, migrated/charts/heatmap-chart.ts at 9bdabac) with its config-carrier children as data props.
import { createMemo } from 'solid-js'

import type { HeatmapChartProps } from '../charts/heatmap'

import { HeatmapShell, heatmapTable } from '../charts/heatmap'

export {
	HEATMAP_DAY_LABELS,
	HEATMAP_DEFAULT_LEVEL_COLORS,
	HEATMAP_DEFAULT_LEVEL_STYLES,
	HEATMAP_LEGEND_LEVELS,
	HeatmapChartLoading,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
} from '../charts/heatmap'
export type {
	HeatmapBin,
	HeatmapCellsProps,
	HeatmapChartLoadingProps,
	HeatmapChartProps,
	HeatmapColumn,
	HeatmapHoverCoordinator,
	HeatmapInteractionBoundaryProps,
	HeatmapInteractionProviderProps,
	HeatmapLayout,
	HeatmapLegendProps,
	HeatmapLegendVariant,
	HeatmapLevelColors,
	HeatmapLevelFillMode,
	HeatmapLevelStyle,
	HeatmapLevelStyles,
	HeatmapMargin,
	HeatmapSeparatorProps,
	HeatmapStatus,
	HeatmapTooltipProps,
	HeatmapWeekStartDay,
	HeatmapYAxisLabelFormat,
	HeatmapYAxisProps,
	HeatmapYAxisTickFilter,
} from '../charts/heatmap'

/**
 * A contribution heatmap: a grid of week columns and weekday rows whose cells are colored by level, with entrance animation, hover dimming, a tooltip and keyboard navigation.
 * Configure `cells`, `xAxis`, `yAxis`, `tooltip` and `separator` via data props; link an external `HeatmapLegend` with `HeatmapInteractionProvider` and `HeatmapInteractionBoundary`.
 * It renders an empty container on the server and draws after mount.
 */
export function HeatmapChart(props: HeatmapChartProps) {
	const table = createMemo(() => heatmapTable(props))
	return <HeatmapShell {...props} table={table()} />
}
