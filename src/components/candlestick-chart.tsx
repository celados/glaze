// bklit's CandlestickChart (ported from bklit-tanstack-charts, MIT, migrated/charts/candlestick-chart.tsx at 9bdabac) with its children as data props.
import { createMemo } from 'solid-js'

import type { CandlestickChartProps } from '../charts/candlestick'

import { CandlestickShell, candlestickTable } from '../charts/candlestick'

export type {
	CandlestickChartProps,
	CandlestickLayerProps,
	CandlestickProps,
	CandlestickTooltipProps,
	OHLCDataPoint,
} from '../charts/candlestick'

/**
 * Candlestick (OHLC) chart: open, high, low and close per period over time, with split-from-center entrance, hover/legend dimming and tooltip.
 * Layers (`candlestick`, `grid`, `xAxis`, `yAxis`, `tooltip`, `referenceAreas`) are data props.
 */
export function CandlestickChart(props: CandlestickChartProps) {
	const table = createMemo(() => candlestickTable(props))
	return <CandlestickShell {...props} table={table()} />
}
