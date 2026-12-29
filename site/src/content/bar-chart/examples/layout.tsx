import { BarChart } from '@celados/glaze/bar-chart'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

type Layout = 'stacked' | 'horizontal'

export default function BarChartLayout() {
	const [layout, setLayout] = createSignal<Layout>('stacked')
	return (
		<div {...stylex.attrs(s.stack)}>
			<SegmentedControl
				aria-label="Layout"
				value={layout()}
				onValueChange={(next) => next && setLayout(next as Layout)}
			>
				<SegmentedControlItem value="stacked" label="Stacked" />
				<SegmentedControlItem value="horizontal" label="Horizontal" />
			</SegmentedControl>
			<BarChart
				data={data}
				xDataKey="month"
				stacked={layout() === 'stacked'}
				stackGap={2}
				orientation={layout() === 'horizontal' ? 'horizontal' : 'vertical'}
				bars={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						lineCap: 'round',
					},
					{
						dataKey: 'profit',
						fill: 'var(--chart-line-secondary)',
						lineCap: 'round',
					},
				]}
				grid={
					layout() === 'horizontal' ? { vertical: true } : { horizontal: true }
				}
				xAxis={layout() === 'stacked'}
				yAxis
				tooltip
				ariaLabel="Revenue and profit by month"
			/>
		</div>
	)
}

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
})

const data = [
	{ month: 'Jan', revenue: 12000, profit: 4500 },
	{ month: 'Feb', revenue: 15500, profit: 5200 },
	{ month: 'Mar', revenue: 11000, profit: 3800 },
	{ month: 'Apr', revenue: 18500, profit: 7100 },
	{ month: 'May', revenue: 16800, profit: 5400 },
	{ month: 'Jun', revenue: 21200, profit: 8800 },
]
