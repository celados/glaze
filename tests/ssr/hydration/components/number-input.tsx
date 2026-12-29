import { createSignal } from 'solid-js'

import { Field, FieldLabel } from '../../../../src/components/field'
import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
	NumberInputScrubArea,
} from '../../../../src/components/number-input'

export const claim = '[data-slot^="number-input"]'

export function Fixture() {
	const [value, setValue] = createSignal<number | null>(2)
	return (
		<section data-testid="number-inputs">
			<Field>
				<FieldLabel>Tickets controlled</FieldLabel>
				<NumberInput value={value()} onValueChange={(next) => setValue(next)}>
					<NumberInputGroup>
						{/* A JSX handle: read once, it hydrates on the server's node. */}
						<NumberInputScrubArea data-testid="tickets-scrub">
							<strong>T</strong>
						</NumberInputScrubArea>
						<NumberInputControl />
						<NumberInputDecrement />
						<NumberInputIncrement />
					</NumberInputGroup>
				</NumberInput>
			</Field>
			<form id="number-input-form" name="number-input-form" action="/form-echo">
				<NumberInput
					name="budget"
					defaultValue={1500}
					format={{ style: 'currency', currency: 'USD' }}
					locale="en-US"
				>
					<NumberInputGroup>
						<NumberInputControl aria-label="Budget" />
					</NumberInputGroup>
				</NumberInput>
				<button type="submit">Save budget</button>
			</form>
		</section>
	)
}
