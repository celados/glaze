// bklit's AreaChart (ported from bklit-tanstack-charts, MIT, migrated/charts/area-chart.tsx at 9bdabac) with its children as data props.
import { createMemo } from 'solid-js'

import type {
	CartesianSeriesEntry,
	TimeSeriesChartProps,
} from '../charts/cartesian'
import type { AreaConfig, PatternAreaConfig } from '../charts/kit'

import { cartesianTable, TimeSeriesShell } from '../charts/cartesian'

export type { AreaConfig, PatternAreaConfig } from '../charts/kit'

export interface AreaChartProps extends TimeSeriesChartProps {
	/** The filled series, painted in order. Each reads its `dataKey` column of `data`. */
	readonly areas: readonly AreaConfig[]
	/** Series filled with a pattern instead of a gradient, painted after `areas`. */
	readonly patternAreas?: readonly PatternAreaConfig[]
}

/**
 * Time-series area chart: filled series with an entrance reveal, a crosshair tooltip with a date pill and spring-damped hover.
 * Layers (`grid`, `xAxis`, `yAxis`, `tooltip`, `background`) are data props.
 */
export function AreaChart(props: AreaChartProps) {
	const table = createMemo(() =>
		cartesianTable(props, [
			...props.areas.map((a): CartesianSeriesEntry => ['area', a]),
			...(props.patternAreas ?? []).map((a): CartesianSeriesEntry => [
				'patternArea',
				a,
			]),
		]),
	)
	return <TimeSeriesShell {...props} table={table()} kindLabel="Area chart" />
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
