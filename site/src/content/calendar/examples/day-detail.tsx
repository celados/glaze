import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import { createSignal } from 'solid-js'

// A fixed today: a demo never reads the clock (the page is cached). In an app,
// start from the real date and leave `today` out.
const today = '2026-10-16'

// A made-up nightly rate, $99 to $189: hashed from the date, so the server
// and the browser draw the same price.
const rate = (date: string) => {
	const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
	const seed = year * 400 + (month - 1) * 32 + day
	return 99 + (((Math.imul(seed, 2654435761) >>> 0) >>> 8) % 10) * 10
}

export default function CalendarCellSize() {
	const [date, setDate] = createSignal<CalendarValue>(today)
	return (
		<Calendar
			today={today}
			cellSize={56}
			weekdayFormat="two-letter"
			value={date()}
			onValueChange={setDate}
			dayDetail={(day) => {
				const price = rate(day)
				// Good deals in green, the rest muted.
				return { text: `$${price}`, tone: price <= 119 ? 'success' : undefined }
			}}
		/>
	)
}
