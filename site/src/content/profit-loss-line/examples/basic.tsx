import { ProfitLossLine } from '@celados/glaze/profit-loss-line'

import '@celados/glaze/chart.css'

export default function ProfitLossLineBasic() {
	return (
		<ProfitLossLine
			data={data}
			line={{ dataKey: 'pnl' }}
			grid={{
				horizontal: false,
				highlightRowValues: [0],
				highlightRowStroke: 'currentColor',
				highlightRowStrokeDasharray: '4,4',
				highlightRowStrokeOpacity: 0.35,
			}}
			xAxis
			tooltip={{ showDatePill: false }}
			ariaLabel="Profit and loss by day"
		/>
	)
}

const data = Array.from({ length: 24 }, (_, i) => ({
	date: Date.UTC(2026, 0, i + 1),
	pnl: Math.round(
		Math.sin(i / 2.5) * 800 + Math.cos(i / 6) * 400 + (i - 12) * 15,
	),
}))
