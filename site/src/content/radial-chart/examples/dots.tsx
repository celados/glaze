import { RadialChart } from '@celados/glaze/radial-chart'

import '@celados/glaze/chart.css'

export default function RadialChartDots() {
	return (
		<RadialChart
			id="energy-dots"
			ariaLabel="Household energy use and forecast"
			data={data}
			series={series}
			nowIndex={now}
			layers={[
				{ kind: 'axis', props: {} },
				{
					kind: 'dot-bar',
					props: {
						layout: 'columns',
						rows: 5,
						maxValue: 3.2,
						dotSize: 0.9,
						ghostDataKey: 'forecast',
						ghostDotSize: 0.9,
						ghostOpacity: 0.6,
						ghostColor: 'var(--muted-foreground)',
						patterns: {
							grid: { preset: 'diagonal-up', strokeWidth: 1.5 },
							ghost: { preset: 'diagonal-up', stroke: 'none' },
						},
					},
				},
				{ kind: 'scrubber', props: { variant: 'dashed' } },
			]}
			center={{
				defaultLabel: 'kWh by 17:59',
				comparisonDataKey: 'forecast',
				suffix: ' kWh',
			}}
			legend={{ suffix: ' kWh' }}
			maxWidth={480}
		/>
	)
}

// Solar and grid kWh per hour, metered up to 17:00; later hours are forecast only.
const usage: [number, number, number][] = [
	[0, 0.6, 0.6],
	[0, 0.5, 0.5],
	[0, 0.4, 0.4],
	[0, 0.4, 0.4],
	[0, 0.5, 0.5],
	[0, 0.7, 0.7],
	[0.1, 1.3, 1.4],
	[0.4, 1.6, 2],
	[0.9, 1, 1.8],
	[1.3, 0.3, 1.5],
	[1.6, 0.1, 1.6],
	[1.8, 0, 1.7],
	[1.9, 0.2, 2],
	[1.8, 0.1, 1.8],
	[1.5, 0.2, 1.7],
	[1.1, 0.9, 1.9],
	[0.7, 1.4, 2.2],
	[0.3, 2.6, 2.8],
	[0.1, 3, 3.2],
	[0, 2.9, 3],
	[0, 2.7, 2.6],
	[0, 1.9, 2],
	[0, 1.4, 1.3],
	[0, 0.8, 0.8],
]
const now = 17
const data = usage.map(([solar, grid, forecast], hour) => ({
	time: `${String(hour).padStart(2, '0')}:00`,
	solar: hour <= now ? solar : null,
	grid: hour <= now ? grid : null,
	forecast,
}))

const series = [
	{ dataKey: 'solar', label: 'Solar', color: 'var(--chart-2)' },
	{ dataKey: 'grid', label: 'Grid', color: 'var(--chart-1)' },
]
