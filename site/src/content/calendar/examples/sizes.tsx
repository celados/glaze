import { Calendar } from '@celados/glaze/calendar'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 24 },
})

export default function CalendarSizes() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Calendar
				weekdayFormat="two-letter"
				size="compact"
				aria-label="Compact"
			/>
			<Calendar
				weekdayFormat="two-letter"
				showOutsideDays={false}
				fixedWeeks
				aria-label="Default"
			/>
		</div>
	)
}
