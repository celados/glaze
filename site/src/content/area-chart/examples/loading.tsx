import { AreaChart } from '@celados/glaze/area-chart'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

type State = 'pulse' | 'sweep' | 'ready'

export default function AreaChartLoadingState() {
	const [state, setState] = createSignal<State>('pulse')
	const loadingStyle = () => (state() === 'sweep' ? 'sweep' : 'pulse')
	return (
		<div {...stylex.props(s.stack)}>
			<SegmentedControl
				aria-label="Chart state"
				value={state()}
				onValueChange={(next) => next && setState(next as State)}
			>
				<SegmentedControlItem value="pulse" label="Pulse" />
				<SegmentedControlItem value="sweep" label="Sweep" />
				<SegmentedControlItem value="ready" label="Ready" />
			</SegmentedControl>
			<AreaChart
				data={data}
				status={state() === 'ready' ? 'ready' : 'loading'}
				areas={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						fadeEdges: true,
						loadingStyle: loadingStyle(),
					},
				]}
				grid={{ horizontal: true }}
				xAxis
				tooltip
				ariaLabel="Revenue"
			/>
		</div>
	)
}

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
})

const data = [
	{ date: '2026-11-01', revenue: 12000 },
	{ date: '2026-11-02', revenue: 13500 },
	{ date: '2026-11-03', revenue: 11000 },
	{ date: '2026-11-04', revenue: 14500 },
	{ date: '2026-11-05', revenue: 15200 },
	{ date: '2026-11-06', revenue: 16000 },
	{ date: '2026-11-07', revenue: 15500 },
	{ date: '2026-11-08', revenue: 17500 },
	{ date: '2026-11-09', revenue: 18500 },
	{ date: '2026-11-10', revenue: 19200 },
	{ date: '2026-11-11', revenue: 21000 },
	{ date: '2026-11-12', revenue: 24000 },
]
