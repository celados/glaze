import { calendarStyle } from '@celados/glaze/stylex/calendar'
import * as stylex from '@stylexjs/stylex'
import {
	Calendar,
	CalendarDay,
	CalendarGrid,
	CalendarHeading,
	CalendarNext,
	CalendarPrevious,
	CalendarWeekday,
	CalendarWeekdays,
	CalendarWeeks,
	type CalendarDayState,
} from '@ui-sdk/solid/calendar'

import { Calendar as GlazeCalendar } from '../../src/components/calendar'
import { IconChevronLeft, IconChevronRight } from '../../src/components/icons'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a calendar built the way an app builds its own,
// from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/calendar`) and the look (`stylex/calendar`).
// The pre-bound `Calendar` sits beside it; tests/storybook/calendar.spec.ts
// checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', alignItems: 'flex-start', gap: size.gap },
})

export function CalendarComposed() {
	const c = calendarStyle()
	return (
		<div {...stylex.props(s.row)}>
			<Calendar
				locale="en-US"
				today="2026-10-16"
				defaultValue="2026-10-14"
				aria-label="Composed"
				{...c.root()}
			>
				<div {...c.header()}>
					<CalendarPrevious {...c.nav()}>
						<IconChevronLeft aria-hidden="true" {...c.navIcon()} />
					</CalendarPrevious>
					<CalendarHeading {...c.heading()} />
					<CalendarNext {...c.nav()}>
						<IconChevronRight aria-hidden="true" {...c.navIcon()} />
					</CalendarNext>
				</div>
				<CalendarGrid {...c.grid()}>
					<CalendarWeekdays>
						{(index) => <CalendarWeekday index={index} {...c.weekday()} />}
					</CalendarWeekdays>
					<CalendarWeeks>
						{(cell) => (
							<CalendarDay value={cell.date} {...c.day()}>
								{(state: CalendarDayState) => (
									<>
										<span {...c.band()} />
										<span {...c.mark()}>{state.label}</span>
									</>
								)}
							</CalendarDay>
						)}
					</CalendarWeeks>
				</CalendarGrid>
			</Calendar>
			<GlazeCalendar
				locale="en-US"
				today="2026-10-16"
				defaultValue="2026-10-14"
				aria-label="Pre-bound"
			/>
		</div>
	)
}
