import { HeatmapChart } from '@celados/glaze/heatmap-chart'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function HeatmapChartLoadingState() {
	const [ready, setReady] = createSignal(false)
	return (
		<div {...stylex.attrs(s.stack)}>
			<button
				type="button"
				{...button({ variant: 'secondary', size: 'compact' })}
				onClick={() => setReady((r) => !r)}
			>
				{ready() ? 'Show loading' : 'Reveal data'}
			</button>
			<HeatmapChart
				data={data}
				status={ready() ? 'ready' : 'loading'}
				cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
				tooltip
				xAxis
				yAxis
				ariaLabel="Activity"
			/>
		</div>
	)
}

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 16,
		width: '100%',
	},
})

// 26 weeks of activity, Sunday-first columns.
const data = Array.from({ length: 26 }, (_, week) => ({
	bin: week,
	bins: Array.from({ length: 7 }, (_, day) => ({
		bin: day,
		date: new Date(Date.UTC(2026, 0, 4 + week * 7 + day, 12)),
		count: Math.max(
			0,
			Math.round(
				2 + 2.5 * Math.sin(week * 0.9 + day * 1.7) + ((week * day) % 3) - 1,
			),
		),
	})),
}))
