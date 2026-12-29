import { DatePicker, type DatePickerValue } from '@celados/glaze/date-picker'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 320, maxWidth: '100%' } })

// A fixed today: the page is cached, so the demo never reads the clock. In an
// app, count from the real date and leave `today` out.
const TODAY = '2026-10-16'

/** An ISO date `days` after TODAY. */
const fromToday = (days: number) => {
	const date = new Date(`${TODAY}T12:00:00Z`)
	date.setUTCDate(date.getUTCDate() + days)
	return date.toISOString().slice(0, 10)
}

// Booked nights, counted from today.
const booked = [3, 4, 5, 11, 12].map(fromToday)

export default function DatePickerBooked() {
	const [stay, setStay] = createSignal<DatePickerValue>(null)
	return (
		<div {...stylex.props(s.column)}>
			<DatePicker
				today={TODAY}
				mode="range"
				label="Check in"
				endLabel="Check out"
				placeholder="Check in"
				endPlaceholder="Check out"
				min={fromToday(0)}
				unavailable={booked}
				value={stay()}
				onValueChange={setStay}
			/>
		</div>
	)
}
