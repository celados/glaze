import { ChartBrushLayout } from '@celados/glaze/chart-brush-layout'
import { LineChart } from '@celados/glaze/line-chart'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function LineChartBrush() {
	return (
		<div {...stylex.props(s.frame)}>
			<ChartBrushLayout
				data={data}
				enabled
				height={72}
				brushStrip={(layout) => (
					<LineChart
						data={data}
						animationDuration={0}
						margin={{ top: 4, right: 40, bottom: 4, left: 40 }}
						style={{ aspectRatio: 'unset', height: '100%' }}
						lines={[
							{
								dataKey: 'users',
								stroke: 'var(--chart-line-primary)',
								fadeEdges: true,
								showHighlight: false,
								animate: false,
							},
						]}
						brush={{
							get initialSelection() {
								return layout.brushSelection
							},
							onSelectionChange: layout.onBrushSelectionChange,
							selectionPattern: { color: 'var(--chart-1)' },
						}}
						ariaLabel="Users, brush"
					/>
				)}
			>
				{(layout) => (
					<LineChart
						data={data}
						xDomain={layout.xDomain}
						xDomainSlotCount={layout.xDomainSlotCount}
						style={{ aspectRatio: 'unset', height: '100%' }}
						lines={[
							{
								dataKey: 'users',
								stroke: 'var(--chart-line-primary)',
								fadeEdges: true,
							},
						]}
						grid={{ horizontal: true }}
						xAxis
						tooltip
						ariaLabel="Users"
					/>
				)}
			</ChartBrushLayout>
		</div>
	)
}

const s = stylex.create({
	frame: { height: 360, width: '100%' },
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
