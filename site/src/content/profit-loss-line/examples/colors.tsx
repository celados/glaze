import { ProfitLossLine } from '@celados/glaze/profit-loss-line'

import '@celados/glaze/chart.css'

export default function ProfitLossLineColors() {
	return (
		<ProfitLossLine
			data={data}
			line={{
				dataKey: 'balance',
				strokeWidth: 2.5,
				positiveColor: 'var(--chart-1)',
				negativeColor: 'var(--chart-4)',
			}}
			grid={{ horizontal: true }}
			xAxis
			yAxis
			tooltip
			ariaLabel="Account balance"
		/>
	)
}

const data = [
	320, 180, -40, -210, -150, 60, 240, 410, 280, -90, -260, -120, 140, 390,
].map((balance, i) => ({ date: Date.UTC(2026, 10, i + 1), balance }))
