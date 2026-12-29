import {
	Waterfall,
	type WaterfallData,
	type WaterfallTone,
} from '@celados/glaze/waterfall'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: '100%' },
})

const requests: WaterfallData = [
	{ value: 'document', label: '/', start: 0, duration: 182 },
	{ value: 'styles', label: 'app.css', start: 190, duration: 96 },
	{ value: 'script', label: 'app.js', start: 192, duration: 410 },
	{ value: 'font', label: 'inter.woff2', start: 300, duration: 720 },
	{ value: 'user', label: 'api/user', start: 610, duration: 240 },
]

const status: Record<string, number> = { user: 503 }
const tone = (value: string): WaterfallTone | undefined =>
	(status[value] ?? 200) >= 500
		? 'danger'
		: value === 'font'
			? 'warning'
			: undefined

export default function WaterfallTones() {
	return (
		<div {...stylex.props(s.frame)}>
			<Waterfall
				aria-label="Requests by status"
				items={requests}
				columns={[
					{
						label: 'Status',
						cell: (item) => String(status[item.value] ?? 200),
					},
				]}
				getTone={(item) => tone(item.value)}
				maxTicks={4}
				format={{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }}
			/>
		</div>
	)
}
