import { button } from '@celados/glaze/stylex/button'
import { Waterfall, type WaterfallData } from '@celados/glaze/waterfall'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
	row: { display: 'flex', gap: 8 },
})

const spans: WaterfallData = [
	{
		value: 'render',
		label: 'render /dashboard',
		start: 0,
		duration: 1200,
		children: [
			{ value: 'session', label: 'session', start: 20, duration: 80 },
			{ value: 'metrics', label: 'metrics', start: 110, duration: 640 },
			{ value: 'alerts', label: 'alerts', start: 110, duration: 260 },
			{ value: 'html', label: 'stream html', start: 760, duration: 420 },
		],
	},
]
const full: [number, number] = [0, 1200]

export default function WaterfallZoom() {
	const [range, setRange] = createSignal(full)
	const zoom = (factor: number) => {
		const [start, end] = range()
		const center = (start + end) / 2
		const half = Math.min(((end - start) * factor) / 2, full[1] / 2)
		const from = Math.min(Math.max(full[0], center - half), full[1] - half * 2)
		setRange([from, from + half * 2])
	}
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => zoom(0.5)}
				>
					Zoom in
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => zoom(2)}
				>
					Zoom out
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setRange(full)}
				>
					Reset
				</button>
			</div>
			<Waterfall
				aria-label="Dashboard render"
				nameLabel="Span"
				items={spans}
				range={range()}
				defaultExpanded={['render']}
				marks={[{ time: 750, label: 'first byte' }]}
				maxTicks={4}
				format={{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }}
			/>
		</div>
	)
}
