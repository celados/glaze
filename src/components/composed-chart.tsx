// bklit's ComposedChart (ported from bklit-tanstack-charts, MIT, migrated/charts/composed-chart.tsx at 9bdabac) with its children as data props.
import { createMemo } from 'solid-js'

import type { ComposedChartProps } from '../charts/composed'

import { composedOrder, ComposedShell, composedTable } from '../charts/composed'

export type { ComposedChartProps, SeriesBarProps } from '../charts/composed'

/**
 * A chart that combines bar (`bars`), area (`areas`) and line (`lines`) series on one shared time x axis and y scale.
 * Paint and tooltip order defaults to `areas`, then `bars`, then `lines` (override with `seriesOrder`).
 */
export function ComposedChart(props: ComposedChartProps) {
	const table = createMemo(() => composedTable(props))
	const order = createMemo(() => composedOrder(props))
	return <ComposedShell {...props} table={table()} order={order()} />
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
