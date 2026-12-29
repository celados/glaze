import { GaugeChart } from '@celados/glaze/gauge-chart'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function GaugeChartLinear() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<GaugeChart
				orientation="linear"
				value={72}
				totalNotches={60}
				spacing={0}
				notchCornerRadius={3}
				notchLengthPercent={38}
				inactiveFillOpacity={0.4}
				useGradient
			/>
			<GaugeChart
				orientation="linear"
				value={72}
				totalNotches={60}
				spacing={0}
				notchCornerRadius={3}
				inactiveFillOpacity={0.4}
				useGradient
				width={320}
				centerValue={428000}
				defaultLabel="ARR run rate"
				prefix="$"
				labelPlacement="bottom"
				labelAlign="center"
			/>
		</div>
	)
}

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 32, width: '100%' },
})
