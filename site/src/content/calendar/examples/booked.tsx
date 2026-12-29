import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import { createSignal } from 'solid-js'

// A fixed today: the page is rendered once and served from a cache, so a demo
// never reads the clock. In an app, leave `today` out (the calendar reads it in
// the browser) and count the nights from the real date.
const today = '2026-10-16'

// Taken nights: 4 to 6, 12, 19 and 20 days out.
const booked = [
	'2026-10-20',
	'2026-10-21',
	'2026-10-22',
	'2026-10-28',
	'2026-11-04',
	'2026-11-05',
]

export default function CalendarBooked() {
	const [stay, setStay] = createSignal<CalendarValue>(null)
	return (
		<Calendar
			mode="range"
			weekdayFormat="two-letter"
			today={today}
			min={today}
			unavailable={booked}
			value={stay()}
			onValueChange={setStay}
		/>
	)
}
