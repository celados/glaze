import { createSignal } from 'solid-js'

import { StatFlow } from '../../../../src/components/stat-flow'

export const claim = '[data-testid="stat-flows"] .gc-stat-flow'

export function Fixture() {
	const [updated, setUpdated] = createSignal(false)
	const nextValue = () => 4820
	return (
		<section data-testid="stat-flows">
			<StatFlow
				data-testid="stat-flow-conditional"
				value={updated() ? nextValue() : 1240}
				label="Active users"
				prefix="$"
				suffix="/mo"
			/>
			<button type="button" onClick={() => setUpdated(true)}>
				Update stat
			</button>
		</section>
	)
}
