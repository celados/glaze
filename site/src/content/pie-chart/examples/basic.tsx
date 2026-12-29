import { PieChart } from '@celados/glaze/pie-chart'

import '@celados/glaze/chart.css'

export default function PieChartBasic() {
	return <PieChart data={data} size={260} ariaLabel="Sales by category" />
}

const data = [
	{ label: 'Electronics', value: 4250, color: 'var(--chart-1)' },
	{ label: 'Clothing', value: 3120, color: 'var(--chart-2)' },
	{ label: 'Food', value: 2100, color: 'var(--chart-3)' },
	{ label: 'Home', value: 1580, color: 'var(--chart-4)' },
	{ label: 'Other', value: 1050, color: 'var(--chart-5)' },
]
