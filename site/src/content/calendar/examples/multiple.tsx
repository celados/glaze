import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import { createSignal } from 'solid-js'

export default function CalendarMultiple() {
	const [dates, setDates] = createSignal<CalendarValue>([])
	return (
		<Calendar
			weekdayFormat="two-letter"
			mode="multiple"
			value={dates()}
			onValueChange={setDates}
		/>
	)
}
