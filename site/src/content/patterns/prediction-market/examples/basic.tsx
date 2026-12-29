import { createSignal } from 'solid-js'

import {
	PredictionMarket,
	type PredictionMarketOrderValue,
} from '~/patterns/blocks/prediction-market'

const outcomes = [
	{ id: 'yes', label: 'Yes', price: 0.167 },
	{ id: 'no', label: 'No', price: 0.834 },
]

export default function PredictionMarketBasic() {
	const [order, setOrder] = createSignal<PredictionMarketOrderValue>({
		mode: 'buy',
		outcomeId: 'yes',
		amount: '115',
	})
	return (
		<PredictionMarket
			outcomes={outcomes}
			value={order()}
			onValueChange={setOrder}
			balance={500}
			positions={{ yes: 125, no: 48 }}
			quickAmounts={[1, 5, 10, 100]}
		/>
	)
}
