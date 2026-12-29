import { ComposedChart } from '@celados/glaze/composed-chart'

import '@celados/glaze/chart.css'

export default function ComposedChartBasic() {
	return (
		<ComposedChart
			data={data}
			areas={[
				{ dataKey: 'runRate', fill: 'var(--chart-4)', fillOpacity: 0.32 },
			]}
			bars={[{ dataKey: 'units', fill: 'var(--chart-3)', radius: 4 }]}
			lines={[
				{ dataKey: 'revenue', stroke: 'var(--chart-1)', strokeWidth: 2.5 },
			]}
			maxBarSize={24}
			grid={{ horizontal: true }}
			xAxis={{ numTicks: 5 }}
			tooltip={{ showCrosshair: false }}
			ariaLabel="Units, run rate and revenue"
		/>
	)
}

const units = [46, 52, 57, 60, 61, 59, 55, 50, 45, 41, 39, 40, 44, 49, 54]
const revenue = [
	101, 104, 106, 107, 106, 104, 101, 98, 96, 95, 96, 99, 103, 107, 111,
]
const runRate = [88, 86, 83, 80, 78, 77, 78, 80, 83, 86, 89, 91, 92, 92, 91]
const data = units.map((value, i) => ({
	date: Date.UTC(2026, 10, i + 1),
	units: value,
	revenue: revenue[i],
	runRate: runRate[i],
}))
