// The sankey's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration (`<SankeyLink/>`, `<SankeyNode/>`, `<SankeyTooltip/>`); the shell reads the table through `propsFor`.
import type { ChildTable } from '../table'
import type { SankeyChartProps } from './sankey-props'

import { tableOf } from '../table'

const oneOf = <Props extends object>(
	value: Props | boolean | undefined,
): Props | undefined => (value === true ? ({} as Props) : value || undefined)

/** The table of a sankey chart, entries in the order the migration's docs compose its children. */
export function sankeyTable(
	props: Pick<SankeyChartProps, 'link' | 'node' | 'tooltip'>,
): ChildTable {
	return tableOf([
		['sankeyLink', oneOf(props.link)],
		['sankeyNode', oneOf(props.node)],
		['sankeyTooltip', oneOf(props.tooltip)],
	])
}
