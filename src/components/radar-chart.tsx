// bklit's RadarChart (ported from bklit-tanstack-charts, MIT, migrated/charts/radar-chart.tsx at 9bdabac) with its `RadarGrid`, `RadarAxis`, `RadarLabels` and `RadarArea` children as data props.
import { createMemo } from 'solid-js'

import type { RadarChartProps } from '../charts/radar'

import { RadarShell, radarTable } from '../charts/radar'

export { DEFAULT_RADAR_COLORS } from '../charts/radar'
export type {
	RadarAreaProps,
	RadarAxisProps,
	RadarChartProps,
	RadarData,
	RadarGridProps,
	RadarLabelsProps,
	RadarMetric,
} from '../charts/radar'

/**
 * Radar (spider) chart that compares several series across the same set of metrics. Compose it from `grid`, `axis`, `labels` and one `areas` entry per series.
 * Hovering or keyboard-focusing a series enlarges it and dims the others. The chart is drawn on the client after mount; on the server it renders an empty shell.
 */
export function RadarChart(props: RadarChartProps) {
	const table = createMemo(() => radarTable(props))
	return <RadarShell {...props} table={table()} />
}
