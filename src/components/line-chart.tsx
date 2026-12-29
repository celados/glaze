// bklit's LineChart (ported from bklit-tanstack-charts, MIT, migrated/charts/line-chart.tsx at 9bdabac) with its children as data props.
import { createMemo } from 'solid-js'

import type {
	CartesianSeriesEntry,
	TimeSeriesChartProps,
} from '../charts/cartesian'
import type { LineConfig } from '../charts/kit'

import { cartesianTable, TimeSeriesShell } from '../charts/cartesian'

export type { LineConfig } from '../charts/kit'

export interface LineChartProps extends TimeSeriesChartProps {
	/** The line series, painted in order. Each reads its `dataKey` column of `data`. */
	readonly lines: readonly LineConfig[]
}

/**
 * Time-series line chart: lines with an entrance reveal, a crosshair tooltip with a date pill and spring-damped hover.
 * Layers (`grid`, `xAxis`, `yAxis`, `tooltip`, `background`) are data props.
 */
export function LineChart(props: LineChartProps) {
	const table = createMemo(() =>
		cartesianTable(
			props,
			props.lines.map((l): CartesianSeriesEntry => ['line', l]),
		),
	)
	return <TimeSeriesShell {...props} table={table()} kindLabel="Line chart" />
}

export type {
	Band,
	BandStroke,
	Weekends,
	Deadline,
	TrendLine,
	GuidePattern,
} from '../charts/cartesian'
export type { ChartGuideProps } from '../charts/cartesian'
