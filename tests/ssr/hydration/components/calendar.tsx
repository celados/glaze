import { createSignal } from 'solid-js'

import {
	Calendar,
	type CalendarValue,
} from '../../../../src/components/calendar'

export const claim = '[data-slot^="calendar"]'

export function Fixture() {
	const [value, setValue] = createSignal<CalendarValue>('2026-10-14')
	// A consumer's conditional expression with a call: the compiler turns it
	// into a memo created at every read of the prop, so a component that reads
	// it per day cell gives the server and the client different hydration ids.
	const [cellSize, setCellSize] = createSignal('auto')
	const orientation = (): string => 'vertical'
	return (
		<section data-testid="calendars">
			<Calendar
				locale="en-US"
				today="2026-10-16"
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Calendar
				data-testid="conditional"
				locale="en-US"
				today="2026-10-16"
				defaultValue="2026-10-14"
				months={2}
				orientation={orientation() === 'vertical' ? 'vertical' : undefined}
				cellSize={cellSize() === 'auto' ? undefined : Number(cellSize())}
			/>
			<button type="button" onClick={() => setCellSize('44')}>
				Cell size 44
			</button>
		</section>
	)
}
