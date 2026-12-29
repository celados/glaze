// bklit's LiveLineChart (ported from bklit-tanstack-charts, MIT, migrated/charts/live-line-chart.tsx at 9bdabac) with its `LiveLine`, `LiveXAxis`, `LiveYAxis` and `ChartTooltip` children as data props.
import { createMemo } from 'solid-js'

import type { LiveLineChartProps } from '../charts/live-line'

import { LiveLineShell, liveLineTable } from '../charts/live-line'

export { detectMomentum } from '../charts/live-line'
export type {
	LiveLineChartProps,
	LiveLineConfig,
	LiveLinePoint,
	LiveXAxisConfig,
	LiveYAxisConfig,
	Momentum,
	MomentumColors,
} from '../charts/live-line'

/**
 * Streaming real-time line chart with a sliding time window, smoothly eased head, pulsing live dot, value badge and interactive crosshair.
 * Append samples to `data`, pass the latest `value`, and configure layers (`line`, `xAxis`, `yAxis`, `tooltip`) through data props.
 * Renders an empty, correctly sized shell on the server and draws after mount.
 */
export function LiveLineChart(props: LiveLineChartProps) {
	const table = createMemo(() => liveLineTable(props))
	return <LiveLineShell {...props} table={table()} />
}
