import { createSignal, Show } from 'solid-js'

import {
	ActionSwapButton,
	ActionSwapText,
} from '../../patterns/effects/action-swap'

export function ActionSwapProbe() {
	const [value, setValue] = createSignal('a')
	const [events, setEvents] = createSignal<string[]>([])
	const [disabled, setDisabled] = createSignal(false)
	const [prevent, setPrevent] = createSignal(false)
	const [cycle, setCycle] = createSignal(true)
	const [mounted, setMounted] = createSignal(true)
	const [count, setCount] = createSignal(0)
	let control: HTMLButtonElement | undefined
	return (
		<div>
			<Show when={mounted()}>
				<ActionSwapButton
					ref={(node) => {
						control = node
					}}
					data-testid="controlled-swap"
					value={value()}
					disabled={disabled()}
					cycle={cycle()}
					items={[
						{ id: 'a', label: 'Alpha' },
						{ id: 'b', label: 'Bravo' },
					]}
					onClick={(event) => {
						if (prevent()) event.preventDefault()
					}}
					onValueChange={(id) => setEvents([...events(), id])}
				/>
				<ActionSwapText value={value()} animation="roll">
					<span>
						<input aria-label="Kept input" />
						<button onClick={() => setCount(count() + 1)}>
							Count {count()}
						</button>
					</span>
				</ActionSwapText>
			</Show>
			<output data-testid="events">{events().join(',')}</output>
			<button onClick={() => setValue(value() === 'a' ? 'b' : 'a')}>
				Change controlled
			</button>
			<button onClick={() => setDisabled(!disabled())}>Toggle disabled</button>
			<button onClick={() => setPrevent(!prevent())}>Toggle prevent</button>
			<button onClick={() => setCycle(!cycle())}>Toggle cycle</button>
			<button onClick={() => control?.focus()}>Focus external ref</button>
			<button onClick={() => setMounted(!mounted())}>Toggle mount</button>
		</div>
	)
}
