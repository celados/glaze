import { StatFlow } from '@celados/glaze/stat-flow'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function StatFlowFormats() {
	return (
		<div {...stylex.props(s.row)}>
			<StatFlow
				value={428000}
				label="ARR"
				formatOptions={{
					style: 'currency',
					currency: 'USD',
					maximumFractionDigits: 0,
				}}
			/>
			<StatFlow
				value={0.274}
				label="Conversion"
				formatOptions={{ style: 'percent', maximumFractionDigits: 1 }}
			/>
			<StatFlow
				value={1.8}
				label="Latency"
				suffix=" s"
				formatOptions={{ maximumFractionDigits: 1 }}
			/>
			<StatFlow
				value={2_400_000}
				label="Pageviews"
				formatOptions={{ notation: 'compact', maximumFractionDigits: 1 }}
			/>
		</div>
	)
}

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', gap: 40 },
})
