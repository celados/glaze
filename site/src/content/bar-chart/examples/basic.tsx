import { BarChart } from '@celados/glaze/bar-chart'

import '@celados/glaze/chart.css'

export default function BarChartBasic() {
	return (
		<BarChart
			data={data}
			xDataKey="month"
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
			grid={{ horizontal: true }}
			xAxis
			tooltip
			ariaLabel="Revenue and profit by month"
		/>
	)
}

const data = [
	{ month: 'Jan', revenue: 12000, profit: 4500 },
	{ month: 'Feb', revenue: 15500, profit: 5200 },
	{ month: 'Mar', revenue: 11000, profit: 3800 },
	{ month: 'Apr', revenue: 18500, profit: 7100 },
	{ month: 'May', revenue: 16800, profit: 5400 },
	{ month: 'Jun', revenue: 21200, profit: 8800 },
]
