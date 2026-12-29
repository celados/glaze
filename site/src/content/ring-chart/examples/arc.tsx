import { RingChart } from '@celados/glaze/ring-chart'

import '@celados/glaze/chart.css'

export default function RingChartArc() {
	return (
		<RingChart
			data={data}
			size={280}
			strokeWidth={8}
			ringGap={8}
			startAngle={-Math.PI * 0.75}
			endAngle={Math.PI * 0.75}
			rings={[{ index: 0, lineCap: 'butt' }]}
			center
			ariaLabel="Sessions by channel"
		/>
	)
}

const data = [
	{ label: 'Organic', value: 4250, maxValue: 5000, color: 'var(--chart-1)' },
	{ label: 'Paid', value: 3120, maxValue: 5000, color: 'var(--chart-2)' },
	{ label: 'Email', value: 2100, maxValue: 5000, color: 'var(--chart-3)' },
	{ label: 'Social', value: 1580, maxValue: 5000, color: 'var(--chart-4)' },
	{ label: 'Referral', value: 1050, maxValue: 5000, color: 'var(--chart-5)' },
]
