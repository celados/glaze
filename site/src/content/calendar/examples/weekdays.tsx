import { Calendar } from '@celados/glaze/calendar'

export default function CalendarWeekdays() {
	return (
		<Calendar weekdayFormat="two-letter" unavailable={{ weekday: [0, 6] }} />
	)
}
