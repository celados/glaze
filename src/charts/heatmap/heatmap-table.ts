// The heatmap's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration
// (`<HeatmapCells/>`, `<HeatmapXAxis/>`, `<HeatmapYAxis/>`, `<HeatmapTooltip/>`, `<HeatmapSeparator/>`).
import type { ChildTable } from '../table'
import type { HeatmapChartProps } from './heatmap-props'

import { oneOf } from '../polar/polar-table'
import { tableOf } from '../table'

/** The table of a heatmap chart. */
export function heatmapTable(
	props: Pick<
		HeatmapChartProps,
		'cells' | 'xAxis' | 'yAxis' | 'tooltip' | 'separator'
	>,
): ChildTable {
	return tableOf([
		['heatmapCells', oneOf(props.cells ?? true)],
		['heatmapXAxis', oneOf(props.xAxis)],
		['heatmapYAxis', oneOf(props.yAxis)],
		['heatmapTooltip', oneOf(props.tooltip)],
		['heatmapSeparator', oneOf(props.separator)],
	])
}
