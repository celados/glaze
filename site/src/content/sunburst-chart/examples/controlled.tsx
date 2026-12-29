import { button } from '@celados/glaze/stylex/button'
import { SunburstChart } from '@celados/glaze/sunburst-chart'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function SunburstChartControlled() {
	const [focusId, setFocusId] = createSignal('Revenue')
	return (
		<div {...stylex.props(s.stack)}>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary', size: 'compact' })}
					onClick={() => setFocusId('Revenue / Product')}
				>
					Product
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary', size: 'compact' })}
					disabled={focusId() === 'Revenue'}
					onClick={() => setFocusId('Revenue')}
				>
					Reset zoom
				</button>
			</div>
			<SunburstChart
				data={data}
				size={360}
				focusId={focusId()}
				onFocusChange={setFocusId}
				center
				labels
			/>
		</div>
	)
}

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
	},
	row: { display: 'flex', gap: 8 },
})

const data = {
	name: 'Revenue',
	children: [
		{
			name: 'Product',
			children: [
				{
					name: 'Enterprise',
					children: [
						{ name: 'Americas', value: 90 },
						{ name: 'EMEA', value: 60 },
						{ name: 'APAC', value: 48 },
					],
				},
				{
					name: 'Pro',
					children: [
						{ name: 'Teams', value: 90 },
						{ name: 'Solo', value: 55 },
					],
				},
				{ name: 'Starter', value: 95 },
			],
		},
		{
			name: 'Services',
			children: [
				{ name: 'Consulting', value: 160 },
				{ name: 'Support', value: 90 },
				{ name: 'Training', value: 55 },
			],
		},
		{
			name: 'Partners',
			children: [
				{ name: 'Referrals', value: 120 },
				{ name: 'Affiliates', value: 75 },
			],
		},
	],
}
