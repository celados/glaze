import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import { InputMessage } from '../../../../src/components/input-message'

export const claim = '[data-slot="textarea"]'

export function Fixture() {
	const [value, setValue] = createSignal('Draft from the server')
	const [sent, setSent] = createSignal('none')
	// A conditional expression with a call compiles to a memo per read: the
	// composer reads its look per suggestion, so it derives it once.
	const pinned = () => false
	const size = (): SizeName => 'compact'
	return (
		<section data-testid="composer">
			<InputMessage
				value={value()}
				onValueChange={(next) => setValue(next)}
				onSend={(message) => setSent(message.text)}
				suggestions={['First prompt', 'Second prompt']}
				size={pinned() ? size() : undefined}
			/>
			<output data-testid="composer-sent">{sent()}</output>
		</section>
	)
}
