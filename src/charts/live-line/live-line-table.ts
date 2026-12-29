// The live line chart's data props and the table they compile to (charts/table.ts): each prop is one config-carrier child of the migration (`<LiveLine/>`, `<LiveXAxis/>`, `<LiveYAxis/>`, `<ChartTooltip/>`).
import type { ChildTable } from '../table'
import type { LiveLineChartProps } from './live-line-props'

import { tableOf } from '../table'

const one = <T extends object>(value: T | boolean | undefined): T | undefined =>
	value === true
		? ({} as T)
		: value === false || value === undefined
			? undefined
			: value

/** The table of a live line chart. */
export function liveLineTable(
	props: Pick<LiveLineChartProps, 'line' | 'xAxis' | 'yAxis' | 'tooltip'>,
): ChildTable {
	return tableOf([
		['liveLine', one(props.line)],
		['liveXAxis', one(props.xAxis)],
		['liveYAxis', one(props.yAxis)],
		['tooltip', one(props.tooltip)],
	])
}
