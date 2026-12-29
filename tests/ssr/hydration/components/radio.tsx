import { createSignal } from 'solid-js'

import { Radio, RadioGroup } from '../../../../src/components/radio'

export const claim = '[data-slot="radio-group"], [data-slot="radio"]'

export function Fixture() {
	const [value, setValue] = createSignal<string | null>('b')
	return (
		<>
			<section data-testid="radios">
				<RadioGroup
					aria-label="Controlled radios"
					value={value()}
					onValueChange={(next) => setValue(next)}
				>
					<Radio index={0} value="a" label="Alpha" />
					<Radio index={1} value="b" label="Beta" />
				</RadioGroup>
			</section>
			{/* A form of radios: it submits before hydration and after it. */}
			<section data-testid="radio-form">
				<form id="radio-prefs" name="radio-prefs" action="/form-echo">
					<RadioGroup aria-label="Speed" name="speed" defaultValue="express">
						<Radio index={0} value="standard" label="Standard" />
						<Radio index={1} value="express" label="Express" />
					</RadioGroup>
					<button type="submit">Save speed</button>
				</form>
			</section>
		</>
	)
}
