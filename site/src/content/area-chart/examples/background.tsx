import { AreaChart } from '@celados/glaze/area-chart'

import '@celados/glaze/chart.css'

export default function AreaChartBackground() {
	return (
		<AreaChart
			data={data}
			background={{ pattern: 'dots', color: 'var(--chart-grid)' }}
			areas={[
				{
					dataKey: 'revenue',
					fill: 'var(--chart-line-primary)',
					fillOpacity: 0.3,
					fadeEdges: true,
				},
			]}
			grid={{ horizontal: true }}
			xAxis
			tooltip
			ariaLabel="Revenue"
		/>
	)
}

const data = [
	{ date: '2026-11-01', revenue: 12000 },
	{ date: '2026-11-02', revenue: 13500 },
	{ date: '2026-11-03', revenue: 11000 },
	{ date: '2026-11-04', revenue: 14500 },
	{ date: '2026-11-05', revenue: 15200 },
	{ date: '2026-11-06', revenue: 16000 },
	{ date: '2026-11-07', revenue: 15500 },
	{ date: '2026-11-08', revenue: 17500 },
	{ date: '2026-11-09', revenue: 18500 },
	{ date: '2026-11-10', revenue: 19200 },
	{ date: '2026-11-11', revenue: 21000 },
	{ date: '2026-11-12', revenue: 24000 },
]
