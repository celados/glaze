import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import { createSignal } from 'solid-js'

// A fixed today: a demo never reads the clock (the page is cached). In an app,
// start from the real date and leave `today` out.
const today = '2026-10-16'

export default function CalendarWeekNumbers() {
	const [date, setDate] = createSignal<CalendarValue>(today)
	return (
		<Calendar
			today={today}
			weekNumbers
			weekStartsOn={1}
			weekdayFormat="two-letter"
			value={date()}
			onValueChange={setDate}
		/>
	)
}
