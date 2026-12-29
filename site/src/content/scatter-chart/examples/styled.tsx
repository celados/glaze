import { ScatterChart } from '@celados/glaze/scatter-chart'

import '@celados/glaze/chart.css'

export default function ScatterChartStyled() {
	return (
		<ScatterChart
			data={data}
			series={[
				{ dataKey: 'sessions', radius: 6, outlineWidth: 1, yGradient: true },
				{
					dataKey: 'conversions',
					fill: 'var(--chart-2)',
					stroke: 'var(--chart-1)',
					fadeOnHover: false,
				},
			]}
			grid={{ horizontal: true }}
			xAxis
			yAxis
			tooltip
			ariaLabel="Sessions and conversions by month"
		/>
	)
}

const data = Array.from({ length: 24 }, (_, i) => ({
	date: new Date(Date.UTC(2025, i, 1)),
	sessions: Math.floor(140 + Math.sin(i / 3) * 90 + ((i * 11) % 40)),
	conversions: Math.floor(70 + Math.cos(i / 2.5) * 55 + ((i * 7) % 35)),
}))
