import { createMemo } from 'solid-js'

import type { TimeSeriesChartProps } from '../charts/cartesian'
import type { ProfitLossLineConfig } from '../charts/cartesian'

import { cartesianTable, TimeSeriesShell } from '../charts/cartesian'

export type { ProfitLossLineConfig } from '../charts/cartesian'

export type ProfitLossLineProps = TimeSeriesChartProps & {
	/** The numeric series to split at zero. */
	readonly line: ProfitLossLineConfig
}

/** Time-series line with separate colors for profits and losses. */
export function ProfitLossLine(props: ProfitLossLineProps) {
	const table = createMemo(() =>
		cartesianTable(props, [['profitLossLine', props.line]]),
	)
	return (
		<TimeSeriesShell
			{...props}
			table={table()}
			kindLabel="Profit and loss chart"
		/>
	)
}
