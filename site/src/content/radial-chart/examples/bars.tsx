import { RadialChart } from '@celados/glaze/radial-chart'

import '@celados/glaze/chart.css'

export default function RadialChartBars() {
	return (
		<RadialChart
			id="energy-bars"
			ariaLabel="Household energy use"
			data={data}
			series={series}
			nowIndex={now}
			valueKeys={['forecast']}
			layers={[
				{ kind: 'axis', props: { valueTicks: 3 } },
				{ kind: 'bar', props: { cornerRadius: 2 } },
				{
					kind: 'line',
					props: { dataKey: 'forecast', dash: true, showNowMarker: false },
				},
				{ kind: 'scrubber', props: { variant: 'gradient' } },
			]}
			center={{ defaultLabel: 'kWh today', suffix: ' kWh' }}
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
