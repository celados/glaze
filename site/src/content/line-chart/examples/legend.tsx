import { ChartLegend } from '@celados/glaze/chart-legend'
import { LineChart } from '@celados/glaze/line-chart'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function LineChartLegend() {
	const [hovered, setHovered] = createSignal<number | null>(null)
	return (
		<div {...stylex.attrs(s.row)}>
			<div {...stylex.attrs(s.chart)}>
				<LineChart
					data={data}
					lines={[
						{ dataKey: 'users', stroke: 'var(--chart-line-primary)' },
						{ dataKey: 'sessions', stroke: 'var(--chart-line-secondary)' },
					]}
					legendHover={hovered()}
					grid={{ horizontal: true }}
					xAxis
					tooltip
					ariaLabel="Users and sessions"
				/>
			</div>
			<div {...stylex.attrs(s.legend)}>
				<ChartLegend
					title="Series"
					items={[
						{ label: 'Users', value: 2400, color: 'var(--chart-line-primary)' },
						{
							label: 'Sessions',
							value: 3600,
							color: 'var(--chart-line-secondary)',
						},
					]}
					hoveredIndex={hovered()}
					onHover={setHovered}
				/>
			</div>
		</div>
	)
}

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 24,
		width: '100%',
	},
	chart: { flexGrow: 1, flexBasis: 320, minWidth: 0 },
	legend: { flexBasis: 160, flexShrink: 0 },
})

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
