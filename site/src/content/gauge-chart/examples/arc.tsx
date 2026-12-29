import { GaugeChart } from '@celados/glaze/gauge-chart'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function GaugeChartArc() {
	const [value, setValue] = createSignal(66)
	return (
		<div {...stylex.props(s.stack)}>
			<GaugeChart
				value={value()}
				centerValue={Math.round(value() * 6500)}
				defaultLabel="ARR run rate"
				formatOptions={{
					style: 'currency',
					currency: 'USD',
					maximumFractionDigits: 0,
				}}
				spacing={25}
				inactiveFillOpacity={0.4}
			/>
			<button
				type="button"
				{...button({ variant: 'secondary', size: 'compact' })}
				onClick={() => setValue((v) => (v === 66 ? 31 : 66))}
			>
				Change value
			</button>
		</div>
	)
}

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
		maxWidth: 360,
	},
})
