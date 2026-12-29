import { DatePicker, type DatePickerValue } from '@celados/glaze/date-picker'
import { TimeInput } from '@celados/glaze/time-input'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	date: { width: 200 },
	time: { width: 112 },
})

// A fixed today: the page is cached, so the demo never reads the clock. In an
// app, start from the real date and leave `today` out.
const today = '2026-10-16'

// A date and a time range: today, 11:00 to 12:45.
export default function DatePickerDateAndTime() {
	const [date, setDate] = createSignal<DatePickerValue>(today)
	const [start, setStart] = createSignal<string | null>('11:00')
	const [end, setEnd] = createSignal<string | null>('12:45')
	return (
		<div {...stylex.attrs(s.row)}>
			<div {...stylex.attrs(s.date)}>
				<DatePicker
					label="Date"
					today={today}
					value={date()}
					onValueChange={setDate}
				/>
			</div>
			<div {...stylex.attrs(s.time)}>
				<TimeInput
					aria-label="Start"
					value={start()}
					onValueChange={setStart}
				/>
			</div>
			<div {...stylex.attrs(s.time)}>
				<TimeInput aria-label="End" value={end()} onValueChange={setEnd} />
			</div>
		</div>
	)
}
