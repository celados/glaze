import { PieChart } from '@celados/glaze/pie-chart'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function PieChartFluid() {
	return (
		<div {...stylex.attrs(s.box)}>
			<PieChart data={data} innerRadius={56} ariaLabel="Sales by category" />
		</div>
	)
}

const s = stylex.create({
	box: { width: '100%', maxWidth: 200 },
})

const data = [
	{ label: 'Electronics', value: 4250, color: 'var(--chart-1)' },
	{ label: 'Clothing', value: 3120, color: 'var(--chart-2)' },
	{ label: 'Food', value: 2100, color: 'var(--chart-3)' },
	{ label: 'Home', value: 1580, color: 'var(--chart-4)' },
	{ label: 'Other', value: 1050, color: 'var(--chart-5)' },
]
