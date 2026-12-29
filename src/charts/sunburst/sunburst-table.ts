// The sunburst's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration (`<SunburstSegment/>`, `<SunburstCenter/>`, `<SunburstLabels/>`, `<SunburstBreadcrumb/>`, `<SunburstHint/>`); the shell reads the table through `propsFor`.
import type { ChildTable } from '../table'
import type { SunburstChartProps } from './sunburst-props'

import { tableOf } from '../table'

const oneOf = <Props extends object>(
	value: Props | boolean | undefined,
): Props | undefined => (value === true ? ({} as Props) : value || undefined)

/** The table of a sunburst chart, entries in the order the migration's docs compose its children. */
export function sunburstTable(
	props: Pick<
		SunburstChartProps,
		'segments' | 'center' | 'labels' | 'hint' | 'breadcrumb'
	>,
): ChildTable {
	return tableOf([
		...(props.segments ?? []).map((seg) => ['sunburstSegment', seg] as const),
		['sunburstCenter', props.center ? {} : undefined],
		['sunburstLabels', oneOf(props.labels)],
		['sunburstHint', oneOf(props.hint)],
		['sunburstBreadcrumb', props.breadcrumb],
	])
}
