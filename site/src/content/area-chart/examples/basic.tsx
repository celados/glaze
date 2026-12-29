import { AreaChart } from '@celados/glaze/area-chart'

import '@celados/glaze/chart.css'

export default function AreaChartBasic() {
	return (
		<AreaChart
			data={data}
			areas={[
				{
					dataKey: 'revenue',
					fill: 'var(--chart-line-primary)',
					fillOpacity: 0.3,
					fadeEdges: true,
				},
				{
					dataKey: 'costs',
					fill: 'var(--chart-line-secondary)',
					fillOpacity: 0.3,
					fadeEdges: true,
				},
			]}
			grid={{ horizontal: true }}
			xAxis
			tooltip
			ariaLabel="Revenue and costs"
		/>
	)
}

const data = [
	{ date: '2026-11-01', revenue: 12000, costs: 8500 },
	{ date: '2026-11-02', revenue: 13500, costs: 9200 },
	{ date: '2026-11-03', revenue: 11000, costs: 7800 },
	{ date: '2026-11-04', revenue: 14500, costs: 10100 },
	{ date: '2026-11-05', revenue: 15200, costs: 10800 },
	{ date: '2026-11-06', revenue: 16000, costs: 11200 },
	{ date: '2026-11-07', revenue: 15500, costs: 10900 },
	{ date: '2026-11-08', revenue: 17500, costs: 12400 },
	{ date: '2026-11-09', revenue: 18500, costs: 13200 },
	{ date: '2026-11-10', revenue: 19200, costs: 13800 },
	{ date: '2026-11-11', revenue: 21000, costs: 15200 },
	{ date: '2026-11-12', revenue: 24000, costs: 17400 },
]
