import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import { createSignal } from 'solid-js'

export default function CalendarRange() {
	const [range, setRange] = createSignal<CalendarValue>(null)
	return (
		<Calendar
			mode="range"
			months={2}
			pageBy="page"
			weekdayFormat="two-letter"
			value={range()}
			onValueChange={setRange}
		/>
	)
}
