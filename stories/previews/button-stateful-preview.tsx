import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import {
	StatefulButton,
	type ButtonState,
} from '../../patterns/effects/stateful-button'
import { buttonStyles as s } from '../../patterns/shared/beui-button'
import { IconArrowRight } from '../../src/components/icons'

export function ButtonStatefulPreview() {
	const [okState, setOkState] = createSignal<ButtonState>('idle')
	const [errorState, setErrorState] = createSignal<ButtonState>('idle')
	const timers: number[] = []
	onCleanup(() => {
		for (const timer of timers) clearTimeout(timer)
	})
	const run = (target: 'ok' | 'error') => {
		const currentState = target === 'ok' ? okState : errorState
		const setState = target === 'ok' ? setOkState : setErrorState
		if (currentState() !== 'idle') return
		setState('loading')
		timers.push(
			window.setTimeout(() => {
				setState(target === 'ok' ? 'success' : 'error')
				timers.push(window.setTimeout(() => setState('idle'), 1800))
			}, 1400),
		)
	}
	return (
		<div
			data-testid="button-stateful-preview"
			{...stylex.attrs(s.statefulPreview)}
		>
			<StatefulButton
				data-testid="stateful-ok"
				state={okState()}
				onClick={() => run('ok')}
				loadingText="Saving"
				successText="Saved"
				icon={
					<IconArrowRight
						aria-hidden="true"
						{...stylex.attrs(s.statefulGlyph)}
					/>
				}
			>
				Save changes
			</StatefulButton>
			<StatefulButton
				data-testid="stateful-error"
				state={errorState()}
				variant="secondary"
				onClick={() => run('error')}
				loadingText="Submitting"
				errorText="Failed"
			>
				Submit
			</StatefulButton>
		</div>
	)
}
