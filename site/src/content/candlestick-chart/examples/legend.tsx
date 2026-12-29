import { CandlestickChart } from '@celados/glaze/candlestick-chart'
import { ChartLegend } from '@celados/glaze/chart-legend'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function CandlestickChartLegend() {
	const [hovered, setHovered] = createSignal<number | null>(null)
	const rising = data.filter((d) => d.close >= d.open).length
	return (
		<div {...stylex.attrs(s.stack)}>
			<CandlestickChart
				data={data}
				candlestick={{ fadedOpacity: 0.25 }}
				referenceAreas={[{ y1: 105, y2: 118, strokeStyle: 'dashed' }]}
				legendHover={hovered()}
				grid={{ horizontal: true }}
				xAxis
				yAxis
				tooltip
				ariaLabel="Daily price"
			/>
			<ChartLegend
				items={[
					{
						label: 'Up days',
						value: rising,
						color: 'oklch(69.6% 0.17 162.48)',
					},
					{
						label: 'Down days',
						value: data.length - rising,
						color: 'oklch(63.7% 0.237 25.331)',
					},
				]}
				hoveredIndex={hovered()}
				onHover={setHovered}
			/>
		</div>
	)
}

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
})

const data = [
	[100, 108, 96, 104],
	[104, 112, 101, 109],
	[109, 115, 105, 108],
	[108, 114, 102, 110],
	[110, 118, 108, 115],
	[115, 120, 111, 113],
	[113, 119, 110, 117],
	[117, 124, 115, 121],
	[121, 126, 118, 120],
	[120, 128, 117, 125],
].map(([open, high, low, close], i) => ({
	date: new Date(Date.UTC(2026, 0, i + 1)),
	open,
	high,
	low,
	close,
}))
