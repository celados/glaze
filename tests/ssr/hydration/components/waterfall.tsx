import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import {
	Waterfall,
	type WaterfallData,
	type WaterfallTone,
} from '../../../../src/components/waterfall'

export const claim = '[data-testid="waterfalls"] [data-slot="waterfall-row"]'

const spans: WaterfallData = [
	{
		value: 'request',
		label: 'GET /api',
		start: 0,
		duration: 320,
		children: [
			{ value: 'auth', label: 'auth', start: 20, duration: 80 },
			{ value: 'query', label: 'db.query', start: 110, duration: 190 },
		],
	},
	{ value: 'render', label: 'render', start: 330, duration: 90 },
]

export function Fixture() {
	const [compact, setCompact] = createSignal(false)
	const [selected, setSelected] = createSignal<string | null>('request')
	const size = (): SizeName => 'compact'
	const tone = (value: string): WaterfallTone | undefined =>
		value === 'query' ? 'warning' : value === 'render' ? 'success' : undefined
	return (
		<section data-testid="waterfalls" style={{ width: '640px' }}>
			<Waterfall
				data-testid="waterfall-conditional"
				aria-label="Trace spans"
				items={spans}
				defaultExpanded={['request']}
				value={selected()}
				onValueChange={setSelected}
				size={compact() ? size() : undefined}
				columns={[{ label: 'Duration', cell: (item) => `${item.duration} ms` }]}
				marks={[{ time: 200, label: 'TTFB' }]}
				getTone={(item) => tone(item.value)}
			/>
			<button type="button" onClick={() => setCompact(true)}>
				Compact waterfall
			</button>
		</section>
	)
}
