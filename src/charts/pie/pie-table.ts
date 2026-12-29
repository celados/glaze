// The pie's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration
// (`<PieSlice/>`, `<PieCenter/>`, the gradient defs); the shell and the definition builder read the table through `propsFor`.
import type { ChildTable } from '../table'
import type { PieChartProps } from './pie-props'

import { gradientEntries } from '../gradients'
import { oneOf } from '../polar/polar-table'
import { tableOf } from '../table'

/** The table of a pie chart, entries in the order the migration's docs compose its children. */
export function pieTable(
	props: Pick<PieChartProps, 'slices' | 'center' | 'gradients'>,
): ChildTable {
	return tableOf([
		...gradientEntries(props.gradients),
		...(props.slices ?? []).map((slice) => ['pieSlice', slice] as const),
		['pieCenter', oneOf(props.center)],
	])
}
