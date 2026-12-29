// The radar's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration (`<RadarGrid/>`, `<RadarAxis/>`, `<RadarLabels/>`, `<RadarArea/>`).
import type { ChildTable } from '../table'
import type { RadarChartProps } from './radar-props'

import { oneOf } from '../polar/polar-table'
import { tableOf } from '../table'

/** The table of a radar chart. */
export function radarTable(
	props: Pick<RadarChartProps, 'grid' | 'axis' | 'labels' | 'areas'>,
): ChildTable {
	return tableOf([
		['radarGrid', oneOf(props.grid)],
		['radarAxis', oneOf(props.axis)],
		['radarLabels', oneOf(props.labels)],
		...(props.areas ?? []).map((area) => ['radarArea', area] as const),
	])
}
