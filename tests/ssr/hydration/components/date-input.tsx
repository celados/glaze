import { DateInput } from '../../../../src/components/date-input'

export const claim = '[data-slot^="date-input"]'

export function Fixture() {
	return (
		<section data-testid="date-inputs">
			<form id="date-input-form" name="date-input-form" action="/form-echo">
				<DateInput
					locale="en-US"
					name="when"
					defaultValue="2026-11-02"
					aria-label="Date in form"
				/>
				<button type="submit">Save date</button>
			</form>
		</section>
	)
}
