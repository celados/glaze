import { RadarChart } from '@celados/glaze/radar-chart'

import '@celados/glaze/chart.css'

export default function RadarChartBasic() {
	return (
		<RadarChart
			data={data}
			metrics={metrics}
			size={360}
			grid
			axis
			labels={{ interactive: true }}
			areas={data.map((_, index) => ({ index }))}
			ariaLabel="Channels compared"
		/>
	)
}

const metrics = [
	{ key: 'engagement', label: 'Engagement' },
	{ key: 'pages', label: 'Pages/session' },
	{ key: 'duration', label: 'Duration' },
	{ key: 'conversion', label: 'Conversion' },
	{ key: 'retention', label: 'Retention' },
]

const data = [
	{
		label: 'Search',
		color: 'var(--chart-1)',
		values: {
			engagement: 72,
			pages: 68,
			duration: 70,
			conversion: 75,
			retention: 65,
		},
	},
	{
		label: 'Display ads',
		color: 'var(--chart-3)',
		values: {
			engagement: 85,
			pages: 45,
			duration: 40,
			conversion: 30,
			retention: 88,
		},
	},
	{
		label: 'Newsletter',
		color: 'var(--chart-4)',
		values: {
			engagement: 45,
			pages: 90,
			duration: 92,
			conversion: 88,
			retention: 42,
		},
	},
]
