import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import { Spinner } from '../../../../src/components/spinner'

export const claim = '[data-testid="spinners"] > span'

export function Fixture() {
	const [custom, setCustom] = createSignal(false)
	const size = () => 24
	const density = (): SizeName => 'compact'
	return (
		<section data-testid="spinners">
			<Spinner
				data-testid="spinner-conditional"
				size={custom() ? size() : undefined}
				density={custom() ? undefined : density()}
				label={custom() ? 'Syncing' : 'Loading'}
			/>
			<Spinner label={false} />
			<button type="button" onClick={() => setCustom(true)}>
				Resize spinner
			</button>
		</section>
	)
}
