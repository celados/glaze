import { ChartLegend } from '@celados/glaze/chart-legend'
import { RadarChart } from '@celados/glaze/radar-chart'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function RadarChartLegend() {
	const [hovered, setHovered] = createSignal<number | null>(null)
	return (
		<div {...stylex.attrs(s.row)}>
			<div {...stylex.attrs(s.chart)}>
				<RadarChart
					data={data}
					metrics={metrics}
					grid
					axis
					labels
					areas={data.map((_, index) => ({ index }))}
					hoveredIndex={hovered()}
					onHoverChange={setHovered}
					ariaLabel="Channels compared"
				/>
			</div>
			<div {...stylex.attrs(s.legend)}>
				<ChartLegend
					items={data.map((d) => ({
						label: d.label,
						value: d.values.conversion,
						color: d.color,
					}))}
					formatValue={(value) => `${value}%`}
					hoveredIndex={hovered()}
					onHover={setHovered}
				/>
			</div>
		</div>
	)
}

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 },
	chart: { width: 300, maxWidth: '100%' },
	legend: { width: 180 },
})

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
