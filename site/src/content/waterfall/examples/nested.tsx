import { button } from '@celados/glaze/stylex/button'
import {
	createWaterfallController,
	Waterfall,
	type WaterfallData,
} from '@celados/glaze/waterfall'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
	row: { display: 'flex', gap: 8 },
})

const trace: WaterfallData = [
	{
		value: 'checkout',
		label: 'POST /checkout',
		start: 0,
		duration: 920,
		children: [
			{ value: 'auth', label: 'auth.verify', start: 12, duration: 64 },
			{
				value: 'cart',
				label: 'cart.load',
				start: 80,
				duration: 310,
				children: [
					{
						value: 'cart-db',
						label: 'db.query carts',
						start: 96,
						duration: 140,
					},
					{
						value: 'prices',
						label: 'pricing.quote',
						start: 240,
						duration: 136,
					},
				],
			},
			{
				value: 'payment',
				label: 'payments.charge',
				start: 400,
				duration: 470,
				children: [
					{ value: 'fraud', label: 'fraud.score', start: 410, duration: 120 },
					{
						value: 'gateway',
						label: 'gateway.capture',
						start: 540,
						duration: 310,
					},
				],
			},
			{ value: 'email', label: 'email.enqueue', start: 880, duration: 30 },
		],
	},
]

export default function WaterfallNested() {
	const spans = createWaterfallController()
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => spans.expandAll()}
				>
					Expand all
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => spans.collapseAll()}
				>
					Collapse all
				</button>
			</div>
			<Waterfall
				aria-label="Checkout trace"
				nameLabel="Span"
				items={trace}
				controller={spans}
				defaultExpanded={['checkout', 'cart']}
				format={{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }}
				maxTicks={3}
			/>
		</div>
	)
}
