import type { JSX } from '@solidjs/web'

import * as Sdk from '@ui-sdk/solid/calendar'
import { createMemo, For, omit, Show, type ComponentProps } from 'solid-js'

import type {
	CalendarDetailTone,
	CalendarStyleOptions,
} from '../stylex/calendar'
import type { StyleArg } from '../stylex/compose'

import { calendarStyle } from '../stylex/calendar'
import { withStyleX } from '../stylex/compose'
import {
	IconChevronDown,
	IconChevronLeft,
	IconChevronRight,
	IconChevronUp,
} from './icons'

// Calendar on UI SDK (docs/ui-sdk-migration/components/calendar.md): UI SDK's
// root and model verbatim (`node_modules/@ui-sdk/solid/docs/components/
// calendar.md`). UI SDK owns the dates (single, multiple, range), the months
// shown and their paging, the grid's keys and its one tab stop, bounds,
// unavailable dates, the range preview and the names; Glaze renders the
// structure (the header, a grid per month) and draws the Fluid calendar.
// Built from public layers only: `primitives/calendar` and `stylex/calendar`.

type CalendarOwn = {
	/** Pins the calendar to one density step; omitted, the size theme. */
	size?: CalendarStyleOptions['size']
	/**
	 * A short detail under a day's number (a price, a count of slots): the text
	 * for the ISO date, or `{ text, tone }` to color it in a status tone (a good
	 * deal in `success`), or nothing. Drawn only; the day's name stays its
	 * date. Give it room with a taller `cellSize` (56 and up).
	 */
	dayDetail?: (
		date: string,
	) => string | { text: string; tone?: CalendarDetailTone } | undefined
	/**
	 * Several `months`: side by side (`horizontal`, the default; they wrap
	 * under each other when narrow), or stacked (`vertical`) under one weekday
	 * row, paged with up and down chevrons. Either way each month carries its
	 * own caption, and the neighbouring months' days are hidden unless
	 * `showOutsideDays` says otherwise, so no date shows twice.
	 */
	orientation?: CalendarStyleOptions['orientation']
	/**
	 * A day's square side in px; omitted, the control height (36, 28 compact).
	 * The numbers keep their size.
	 */
	cellSize?: number
	/**
	 * ISO week numbers in a muted column before each week. They are drawn
	 * only: UI SDK's grid has no row headers, so screen readers do not hear
	 * them. Pair with `weekStartsOn={1}`, ISO weeks start on Monday.
	 */
	weekNumbers?: boolean
	/**
	 * The Previous and Next buttons' names; omitted, UI SDK's ("Previous month",
	 * "Next month", in the locale where UI SDK has one).
	 */
	previousLabel?: string
	nextLabel?: string
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Calendar` props verbatim (docs: `@ui-sdk/solid`
 * `components/calendar.md`): `mode` (`"single"`, `"multiple"`, `"range"`),
 * `value`, `defaultValue`, `onValueChange(value, details)`, `month`,
 * `defaultMonth`, `onMonthChange`, `min`, `max`, `unavailable`, `disabled`,
 * `readOnly`, `deselectable`, `onFocusedChange`, `onAnchorChange`, `months`
 * (side by side, wrapping when narrow), `pageBy`, `locale`, `weekStartsOn`,
 * `weekdayFormat`, `monthFormat`, `fixedWeeks`, `showOutsideDays`, `today`,
 * `timeZone`, `minDays`, `maxDays`, `allowUnavailable`, `controller`, `debug`,
 * `render` and the `<div>`'s attributes. `children` is withheld: Glaze renders
 * the header and the grids; another structure uses
 * `@ui-sdk/solid/calendar`.
 */
export type CalendarProps = Omit<
	ComponentProps<typeof Sdk.Calendar>,
	keyof CalendarOwn | 'children'
> &
	CalendarOwn

const own = [
	'size',
	'dayDetail',
	'orientation',
	'cellSize',
	'weekNumbers',
	'previousLabel',
	'nextLabel',
	'styles',
] as const

/**
 * A month grid (or several) to pick a date, dates or a range: arrows move by
 * day and week, Page Up and Down by month, Enter or Space picks; a range
 * previews under the pointer and Escape drops an unfinished one.
 */
export function Calendar(props: CalendarProps) {
	const rest = omit(props, ...own, 'class', 'style')
	// Every prop the grids read is derived here, once, in a memo. The month
	// and day callbacks run per cell, and a prop an app writes as a
	// conditional expression with a call (`cellSize={auto ? undefined :
	// Number(size)}`) compiles to a memo created at each read: read per cell,
	// those memos shift the server's and the client's hydration ids apart.
	const count = createMemo(() => Math.max(1, props.months ?? 1))
	const several = () => count() > 1
	const stacked = createMemo(
		() => several() && props.orientation === 'vertical',
	)
	const weekNumbers = createMemo(() => !!props.weekNumbers)
	const dayDetail = createMemo(() => props.dayDetail)
	const look = createMemo(() =>
		calendarStyle({
			size: props.size,
			months: count(),
			orientation: props.orientation,
			cellSize: props.cellSize,
		}),
	)
	const offsets = () => Array.from({ length: count() }, (_, i) => i)
	const detail = (date: string) => {
		const value = dayDetail()?.(date)
		if (value === undefined || value === '') return undefined
		return typeof value === 'string' ? { text: value } : value
	}
	const detailLook = (tone: CalendarDetailTone | undefined) =>
		tone === 'success'
			? look().detailSuccess()
			: tone === 'warning'
				? look().detailWarning()
				: tone === 'danger'
					? look().detailDanger()
					: look().detail()
	const grid = (offset: number) => (
		<Sdk.CalendarGrid
			offset={offset}
			{...look().grid()}
			render={(
				gridProps: JSX.HTMLAttributes<HTMLTableElement>,
				state: Sdk.CalendarGridState,
			) => {
				const table = <table {...gridProps} />
				const body = weekNumbers() ? (
					<div {...look().gridRow()}>
						<div aria-hidden="true" {...look().weekNumbers()}>
							<For each={state.weeks}>
								{(week) => (
									<span {...look().weekNumber()}>{isoWeek(week)}</span>
								)}
							</For>
						</div>
						{table}
					</div>
				) : (
					table
				)
				return several() ? (
					<div {...look().month()}>
						<div aria-hidden="true" {...look().caption()}>
							{state.label}
						</div>
						{body}
					</div>
				) : (
					body
				)
			}}
		>
			<Sdk.CalendarWeekdays
				{...(stacked() && offset === 0
					? look().pinnedWeekdays()
					: look().weekdays())}
			>
				{(index) => (
					<Sdk.CalendarWeekday
						index={index}
						{...(stacked() && offset > 0
							? look().sharedWeekday()
							: look().weekday())}
					/>
				)}
			</Sdk.CalendarWeekdays>
			<Sdk.CalendarWeeks>
				{(cell) => (
					<Sdk.CalendarDay value={cell.date} {...look().day()}>
						{(state: Sdk.CalendarDayState) => (
							<>
								<span {...look().band()} />
								<span {...look().mark()}>
									{state.label}
									<Show when={!state.outside && detail(state.date)}>
										{(d) => <span {...detailLook(d().tone)}>{d().text}</span>}
									</Show>
								</span>
							</>
						)}
					</Sdk.CalendarDay>
				)}
			</Sdk.CalendarWeeks>
		</Sdk.CalendarGrid>
	)
	return (
		<Sdk.Calendar
			{...rest}
			showOutsideDays={props.showOutsideDays ?? (several() ? false : undefined)}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			<div {...look().header()}>
				<Sdk.CalendarPrevious
					aria-label={props.previousLabel}
					{...look().nav()}
				>
					<Show
						when={stacked()}
						fallback={
							<IconChevronLeft aria-hidden="true" {...look().navIcon()} />
						}
					>
						<IconChevronUp aria-hidden="true" {...look().navIcon()} />
					</Show>
				</Sdk.CalendarPrevious>
				<Sdk.CalendarHeading {...look().heading()} />
				<Sdk.CalendarNext aria-label={props.nextLabel} {...look().nav()}>
					<Show
						when={stacked()}
						fallback={
							<IconChevronRight aria-hidden="true" {...look().navIcon()} />
						}
					>
						<IconChevronDown aria-hidden="true" {...look().navIcon()} />
					</Show>
				</Sdk.CalendarNext>
			</div>
			<div {...look().months()}>
				<For each={offsets()}>{(offset) => grid(offset)}</For>
			</div>
		</Sdk.Calendar>
	)
}

/** The ISO week of a week row: the week its Thursday falls in. */
function isoWeek(week: readonly { date: string }[]) {
	const days = week.map((cell) => {
		const [y = 0, m = 1, d = 1] = cell.date.split('-').map(Number)
		return new Date(Date.UTC(y, m - 1, d))
	})
	const thursday =
		days.find((day) => day.getUTCDay() === 4) ??
		new Date(days[0]!.getTime() + ((4 - days[0]!.getUTCDay() + 7) % 7) * 864e5)
	const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1)
	return Math.floor((thursday.getTime() - yearStart) / 864e5 / 7) + 1
}

export {
	createCalendarController,
	type CalendarAnchorChangeReason,
	type CalendarChangeOptions,
	type CalendarController,
	type CalendarDayState,
	type CalendarFocusedChangeReason,
	type CalendarMode,
	type CalendarMonthChangeReason,
	type CalendarState,
	type CalendarValue,
	type CalendarValueChangeReason,
	type DateMatchers,
} from '@ui-sdk/solid/calendar'
