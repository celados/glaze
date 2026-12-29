import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	PredictionMarket,
	type PredictionMarketOrderValue,
} from '../../../patterns/blocks/prediction-market'
import { previewStory } from '../../previews/preview-story'

const p = stylex.create({
	centered: {
		display: 'flex',
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
	},
})

const outcomes = [
	{ id: 'yes', label: 'Yes', price: 0.167 },
	{ id: 'no', label: 'No', price: 0.834 },
]
function PredictionMarketPreview() {
	const [order, setOrder] = createSignal<PredictionMarketOrderValue>({
		mode: 'buy',
		outcomeId: 'yes',
		amount: '115',
	})
	return (
		<div {...stylex.props(p.centered)}>
			<PredictionMarket
				outcomes={outcomes}
				value={order()}
				onValueChange={setOrder}
				balance={500}
				positions={{ yes: 125, no: 48 }}
				quickAmounts={[1, 5, 10, 100]}
			/>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Prediction Market' } satisfies Meta

export default meta

/** A binary-outcome order ticket with quotes, balance and positions. */
export const Default = previewStory(() => <PredictionMarketPreview />)
