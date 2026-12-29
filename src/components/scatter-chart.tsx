// bklit's ScatterChart (ported from bklit-tanstack-charts, MIT, migrated/charts/scatter-chart.tsx at 9bdabac) with its children as data props.
import { createMemo } from 'solid-js'

import type { ScatterChartProps } from '../charts/scatter'

import { ScatterShell, scatterTable } from '../charts/scatter'

export type {
	ScatterChartPhase,
	ScatterChartProps,
	ScatterLayerProps,
	ScatterSeriesProps,
	ScatterTooltipProps,
} from '../charts/scatter'

/**
 * Time-series scatter chart. Points enter one after another; hover or keyboard focus highlights the nearest x column and reports its values through the tooltip.
 * Layers (`series`, `grid`, `xAxis`, `yAxis`, `tooltip`, `gradients`) are data props.
 */
export function ScatterChart(props: ScatterChartProps) {
	const table = createMemo(() => scatterTable(props))
	return <ScatterShell {...props} table={table()} />
}
