import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Confirmation,
	type ConfirmationState,
} from '~/patterns/agents/confirmation'

const s = stylex.create({
	column: {
		display: 'flex',
		width: '100%',
		maxWidth: 520,
		flexDirection: 'column',
		gap: 12,
	},
	reset: { alignSelf: 'flex-start' },
})

export default function ConfirmationBasic() {
	const [state, setState] = createSignal<ConfirmationState>('requested')
	return (
		<div {...stylex.props(s.column)}>
			<Confirmation
				title="Run bun run build?"
				description="Builds the library and writes dist/ in the working directory."
				state={state()}
				onApprove={() => setState('approved')}
				onDeny={() => setState('denied')}
			/>
			<button
				type="button"
				onClick={() => setState('requested')}
				{...button({ variant: 'secondary', size: 'compact' }, s.reset)}
			>
				Ask again
			</button>
		</div>
	)
}
