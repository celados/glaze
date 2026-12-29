import { createSignal } from 'solid-js'

import {
	DatePicker,
	type DatePickerValue,
} from '../../../../src/components/date-picker'

export const claim = '[data-slot^="date-picker"]'

export function Fixture() {
	const [value, setValue] = createSignal<DatePickerValue>('2026-10-14')
	return (
		<section data-testid="date-pickers">
			<form>
				<DatePicker
					locale="en-US"
					today="2026-10-16"
					label="Due date"
					name="due"
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
			</form>
			<output data-testid="date-picker-value">{value() ?? 'none'}</output>
		</section>
	)
}
