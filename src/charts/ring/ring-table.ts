// The ring's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration (`<Ring/>`, `<RingCenter/>`).
import type { ChildTable } from '../table'
import type { RingChartProps } from './ring-props'

import { oneOf } from '../polar/polar-table'
import { tableOf } from '../table'

/** The table of a ring chart. */
export function ringTable(
	props: Pick<RingChartProps, 'rings' | 'center'>,
): ChildTable {
	return tableOf([
		...(props.rings ?? []).map((ring) => ['ring', ring] as const),
		['ringCenter', oneOf(props.center)],
	])
}
