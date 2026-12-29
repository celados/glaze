import { IconArrowRight } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import {
	StatefulButton,
	type ButtonState,
} from '~/patterns/effects/stateful-button'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	icon: { width: 16, height: 16 },
})

export default function StatefulButtonBasic() {
	const [saved, setSaved] = createSignal<ButtonState>('idle')
	const [submitted, setSubmitted] = createSignal<ButtonState>('idle')
	const timers: number[] = []
	onCleanup(() => timers.forEach(clearTimeout))
	// A fake request: loading, then the outcome, then back to idle.
	const run = (
		state: () => ButtonState,
		setState: (state: ButtonState) => void,
		outcome: 'success' | 'error',
	) => {
		if (state() !== 'idle') return
		setState('loading')
		timers.push(
			window.setTimeout(() => {
				setState(outcome)
				timers.push(window.setTimeout(() => setState('idle'), 1800))
			}, 1400),
		)
	}
	return (
		<div {...stylex.props(s.column)}>
			<StatefulButton
				state={saved()}
				onClick={() => run(saved, setSaved, 'success')}
				loadingText="Saving"
				successText="Saved"
				icon={<IconArrowRight aria-hidden="true" {...stylex.props(s.icon)} />}
			>
				Save changes
			</StatefulButton>
			<StatefulButton
				state={submitted()}
				variant="secondary"
				onClick={() => run(submitted, setSubmitted, 'error')}
				loadingText="Submitting"
				errorText="Failed"
			>
				Submit
			</StatefulButton>
		</div>
	)
}
