import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Calendar,
	createCalendarController,
	type CalendarValue,
} from '../../src/components/calendar'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Calendar on UI SDK (docs/ui-sdk-migration/components/calendar.md): each case
// is one of UI SDK's documented states with Glaze's look, on a fixed today
// (2026-10-16) so every run shows the same month. The e2e is
// tests/storybook/calendar.spec.ts and tests/conformance/calendar.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

const today = '2026-10-16'
const show = (value: CalendarValue) =>
	Array.isArray(value) ? value.join(' → ') || 'none' : (value ?? 'none')

/** One date; the value and the reason mirrored. */
export function CalendarSingle() {
	const [value, setValue] = createSignal<CalendarValue>('2026-10-14')
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.attrs(s.column)}>
			<Calendar
				locale="en-US"
				today={today}
				value={value()}
				onValueChange={(next, details) => {
					setValue(next)
					setReason(details.reason)
				}}
			/>
			<Readout name="value">{show(value())}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** `mode="range"`: a start, then an end; the band between. */
export function CalendarRange() {
	const [value, setValue] = createSignal<CalendarValue>([
		'2026-10-14',
		'2026-10-17',
	])
	return (
		<div {...stylex.attrs(s.column)}>
			<Calendar
				locale="en-US"
				mode="range"
				today={today}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{show(value())}</Readout>
		</div>
	)
}

/** Two months side by side, paging by both. */
export function CalendarTwoMonths() {
	return (
		<Calendar
			locale="en-US"
			mode="range"
			months={2}
			pageBy="page"
			monthFormat="short"
			today={today}
			defaultValue={['2026-10-28', '2026-11-03']}
		/>
	)
}

/** `orientation="vertical"`: two months stacked under one weekday row. */
export function CalendarStacked() {
	return (
		<Calendar
			locale="en-US"
			mode="range"
			months={2}
			orientation="vertical"
			weekdayFormat="two-letter"
			today={today}
			defaultValue={['2026-10-28', '2026-11-03']}
		/>
	)
}

/** `cellSize={56}` with a toned `dayDetail`: good deals in green. */
export function CalendarCellSize() {
	return (
		<Calendar
			locale="en-US"
			cellSize={56}
			weekdayFormat="two-letter"
			today={today}
			defaultValue={today}
			dayDetail={(date) => {
				const price = priceOf(date)
				return { text: `$${price}`, tone: price <= 90 ? 'success' : undefined }
			}}
		/>
	)
}

/** `weekNumbers` with weeks starting on Monday. */
export function CalendarWeekNumbers() {
	return (
		<Calendar
			locale="en-US"
			weekNumbers
			weekStartsOn={1}
			weekdayFormat="two-letter"
			today={today}
			defaultValue={today}
		/>
	)
}

/** `mode="multiple"`: presses toggle dates. */
export function CalendarMultiple() {
	const [value, setValue] = createSignal<CalendarValue>([
		'2026-10-05',
		'2026-10-07',
	])
	return (
		<div {...stylex.attrs(s.column)}>
			<Calendar
				locale="en-US"
				mode="multiple"
				today={today}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{show(value())}</Readout>
		</div>
	)
}

/** Booked nights are unavailable: struck through, focusable, never an end. */
export function CalendarBooked() {
	const [value, setValue] = createSignal<CalendarValue>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<Calendar
				locale="en-US"
				mode="range"
				today={today}
				unavailable={['2026-10-20', '2026-10-21', { weekday: [0] }]}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{show(value())}</Readout>
		</div>
	)
}

const priceOf = (date: string) => 80 + ((Number(date.slice(8)) * 7) % 5) * 10

/** `dayDetail`: a nightly price under each day of the month. */
export function CalendarDayDetail() {
	return (
		<Calendar
			locale="en-US"
			today={today}
			defaultValue={today}
			dayDetail={(date) => `$${priceOf(date)}`}
		/>
	)
}

/** The compact size, without the neighbouring months' days. */
export function CalendarCompact() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Calendar
				locale="en-US"
				size="compact"
				today={today}
				defaultValue={today}
			/>
			<Calendar
				locale="en-US"
				today={today}
				defaultValue={today}
				showOutsideDays={false}
				fixedWeeks
			/>
		</div>
	)
}

/** `min` and `max`: days outside are disabled, Previous stops at its month. */
export function CalendarBounds() {
	return (
		<Calendar
			locale="en-US"
			today={today}
			min="2026-10-10"
			max="2026-10-25"
			defaultValue={today}
		/>
	)
}

/** Disabled and read-only. */
export function CalendarDisabled() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Calendar
				locale="en-US"
				aria-label="Disabled"
				today={today}
				defaultValue={today}
				disabled
			/>
			<Calendar
				locale="en-US"
				aria-label="Read-only"
				today={today}
				defaultValue={today}
				readOnly
			/>
		</div>
	)
}

/** A controller picks a date, and turns to a date and focuses it. */
export function CalendarController() {
	const calendar = createCalendarController()
	const [month, setMonth] = createSignal('2026-10')
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => calendar.setValue('2026-10-28')}
				>
					Pick October 28
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => calendar.focus('2026-12-25')}
				>
					Go to Christmas
				</button>
			</div>
			<Calendar
				locale="en-US"
				today={today}
				controller={calendar}
				onMonthChange={(next) => setMonth(next)}
			/>
			<Readout name="month">{month()}</Readout>
		</div>
	)
}

/** German names with a Monday start, and right to left. */
export function CalendarLocale() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Calendar
				locale="de-DE"
				today={today}
				defaultValue={today}
				previousLabel="Vormonat"
				nextLabel="Folgemonat"
			/>
			<div dir="rtl">
				<Calendar locale="en-US" today={today} defaultValue={today} />
			</div>
		</div>
	)
}
