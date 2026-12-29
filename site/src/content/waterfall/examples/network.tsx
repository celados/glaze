import { colors, size } from '@celados/glaze/tokens.stylex'
import { Waterfall, type WaterfallData } from '@celados/glaze/waterfall'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const requests: WaterfallData = [
	{ value: 'document', label: '/', start: 0, duration: 182 },
	{ value: 'styles', label: 'app.css', start: 190, duration: 96 },
	{ value: 'script', label: 'app.js', start: 192, duration: 410 },
	{ value: 'font', label: 'inter.woff2', start: 300, duration: 220 },
	{ value: 'user', label: 'api/user', start: 610, duration: 240 },
	{ value: 'avatar', label: 'avatar.png', start: 860, duration: 150 },
]

const sizes: Record<string, string> = {
	document: '14 kB',
	styles: '8 kB',
	script: '212 kB',
	font: '48 kB',
	user: '1 kB',
	avatar: '36 kB',
}

export default function WaterfallNetwork() {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(s.column)}>
			<Waterfall
				aria-label="Network requests"
				items={requests}
				columns={[{ label: 'Size', cell: (item) => sizes[item.value] ?? '' }]}
				marks={[{ time: 620, label: 'DOMContentLoaded' }]}
				maxTicks={4}
				format={{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }}
				value={value()}
				onValueChange={setValue}
				getBarLabel={(request, { start, duration }) =>
					`${sizes[request.value]}, starts at ${start}, takes ${duration}`
				}
			/>
			<p {...stylex.props(s.readout)}>Selected: {value() ?? 'nothing'}</p>
		</div>
	)
}
