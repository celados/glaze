import { TimeInput } from '../../../../src/components/time-input'

export const claim = '[data-slot^="time-input"]'

export function Fixture() {
	return (
		<section data-testid="time-inputs">
			<form id="time-input-form" name="time-input-form" action="/form-echo">
				<TimeInput
					locale="en-US"
					name="when"
					defaultValue="09:30"
					aria-label="Time in form"
				/>
				<button type="submit">Save time</button>
			</form>
		</section>
	)
}
