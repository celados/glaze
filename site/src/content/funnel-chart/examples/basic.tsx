import { FunnelChart } from '@celados/glaze/funnel-chart'

import '@celados/glaze/chart.css'

export default function FunnelChartBasic() {
	return (
		<FunnelChart
			data={data}
			color="var(--chart-1)"
			layers={3}
			ariaLabel="Sales funnel"
		/>
	)
}

const data = [
	{ label: 'Visitors', value: 12400, displayValue: '12.4k' },
	{ label: 'Leads', value: 6800, displayValue: '6.8k' },
	{ label: 'Qualified', value: 3200, displayValue: '3.2k' },
	{ label: 'Proposals', value: 1500, displayValue: '1.5k' },
	{ label: 'Closed', value: 620, displayValue: '620' },
]
