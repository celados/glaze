import { ChartLegend } from '@celados/glaze/chart-legend'
import { ComposedChart } from '@celados/glaze/composed-chart'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function ComposedChartStacked() {
	const [hovered, setHovered] = createSignal<number | null>(null)
	return (
		<div {...stylex.props(s.stack)}>
			<ComposedChart
				data={data}
				stacked
				stackGap={2}
				maxBarSize={24}
				bars={[
					{ dataKey: 'units', fill: 'var(--chart-3)', radius: 3 },
					{ dataKey: 'runRate', fill: 'var(--chart-4)', radius: 3 },
				]}
				lines={[
					{ dataKey: 'revenue', stroke: 'var(--chart-1)', strokeWidth: 2 },
				]}
				legendHover={hovered()}
				grid={{ horizontal: true }}
				xAxis={{ numTicks: 5 }}
				yAxis
				tooltip
				margin={{ left: 48 }}
				ariaLabel="Units, run rate and revenue"
			/>
			<ChartLegend
				items={[
					{ label: 'Units', value: 752, color: 'var(--chart-3)' },
					{ label: 'Run rate', value: 1274, color: 'var(--chart-4)' },
					{ label: 'Revenue', value: 1538, color: 'var(--chart-1)' },
				]}
				hoveredIndex={hovered()}
				onHover={setHovered}
			/>
		</div>
	)
}

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
})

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
