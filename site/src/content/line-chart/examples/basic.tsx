import { LineChart } from '@celados/glaze/line-chart'

import '@celados/glaze/chart.css'

export default function LineChartBasic() {
	return (
		<LineChart
			data={data}
			lines={[
				{
					dataKey: 'users',
					stroke: 'var(--chart-line-primary)',
					dashFromIndex: 24,
					dashArray: '6,4',
				},
				{ dataKey: 'sessions', stroke: 'var(--chart-line-secondary)' },
			]}
			chartMarkers={[{ items: markers }]}
			referenceAreas={[{ y1: 2800, y2: 3400, strokeStyle: 'dashed' }]}
			grid={{ horizontal: true }}
			xAxis
			yAxis
			tooltip
			ariaLabel="Users and sessions"
		/>
	)
}

const users = [
	1200, 1350, 1100, 1450, 1380, 1520, 1600, 1480, 1550, 1420, 1680, 1750, 1620,
	1580, 1720, 1850, 1780, 1650, 1920, 1880, 1750, 1980, 2050, 1920, 2100, 2180,
	2050, 2250, 2320, 2400,
]
const sessions = users.map((value, i) => Math.round(value * 1.5 + (i % 4) * 60))
const data = users.map((value, i) => ({
	date: new Date(Date.UTC(2026, 10, i + 1)),
	users: value,
	sessions: sessions[i],
}))

const markers = [
	{
		date: new Date(Date.UTC(2026, 10, 9)),
		icon: '🐛',
		title: 'Bug fix',
		description: 'Tooltip positioning',
	},
	{
		date: new Date(Date.UTC(2026, 10, 25)),
		icon: '🚀',
		title: 'v1.2 released',
		description: 'New chart animations',
	},
]
