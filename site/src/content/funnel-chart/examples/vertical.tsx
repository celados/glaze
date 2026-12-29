import { FunnelChart } from '@celados/glaze/funnel-chart'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function FunnelChartVertical() {
	return (
		<div {...stylex.attrs(s.box)}>
			<FunnelChart
				data={data}
				orientation="vertical"
				color="var(--chart-1)"
				edges="straight"
				grid
				labelLayout="grouped"
				labelAlign="start"
				ariaLabel="Sales funnel"
			/>
		</div>
	)
}

const s = stylex.create({
	box: { width: '100%', maxWidth: 340 },
})

const data = [
	{ label: 'Visitors', value: 12400, displayValue: '12.4k' },
	{ label: 'Leads', value: 6800, displayValue: '6.8k' },
	{ label: 'Qualified', value: 3200, displayValue: '3.2k' },
	{ label: 'Proposals', value: 1500, displayValue: '1.5k' },
	{ label: 'Closed', value: 620, displayValue: '620' },
]
