// The choropleth's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration (`<ChoroplethFeatureComponent/>`, `<ChoroplethGraticule/>`, `<ChoroplethTooltip/>`); the shell reads the table through `propsFor`.
import type { ChildTable } from '../table'
import type { ChoroplethChartProps } from './choropleth-props'

import { tableOf } from '../table'

const oneOf = <Props extends object>(
	value: Props | boolean | undefined,
): Props | undefined => (value === true ? ({} as Props) : value || undefined)

/** The table of a choropleth chart, entries in the order the migration's docs compose its children. */
export function choroplethTable(
	props: Pick<ChoroplethChartProps, 'feature' | 'graticule' | 'tooltip'>,
): ChildTable {
	return tableOf([
		['choroplethFeature', oneOf(props.feature)],
		['choroplethGraticule', oneOf(props.graticule)],
		['choroplethTooltip', oneOf(props.tooltip)],
	])
}
