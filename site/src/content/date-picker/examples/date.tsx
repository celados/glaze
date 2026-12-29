import { DatePicker, type DatePickerValue } from '@celados/glaze/date-picker'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function DatePickerDate() {
	const [date, setDate] = createSignal<DatePickerValue>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<DatePicker
				label="Date"
				placeholder="Pick a date"
				clearable
				value={date()}
				onValueChange={setDate}
			/>
		</div>
	)
}
