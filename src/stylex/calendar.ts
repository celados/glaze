import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { calendarStyles as s, dayMarker } from '../styles/calendar.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'

// `@celados/glaze/stylex/calendar`: the Calendar look, one function per part,
// over UI SDK's calendar parts (`@celados/glaze/primitives/calendar`, also
// exported by `primitives/date-picker`). The raw styles are
// src/styles/calendar.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Calendar {...root()}>                         UI SDK's root
//     <div {...header()}>
//       <CalendarPrevious {...nav()}><svg {...navIcon()} /></CalendarPrevious>
//       <CalendarHeading {...heading()} />
//       <CalendarNext {...nav()}><svg {...navIcon()} /></CalendarNext>
//     </div>
//     <div {...months()}>                          one grid per month shown
//       <CalendarGrid offset={0} {...grid()}>      a `<table role="grid">`
//         <CalendarWeekdays>{(i) => <CalendarWeekday index={i} {...weekday()} />}</…>
//         <CalendarWeeks>{(cell) =>
//           <CalendarDay value={cell.date} {...day()}>  the focusable `<td>`
//             <span {...band()} />                     a range's band
//             <span {...mark()}>{label}<span {...detail()} /></span>
//           </CalendarDay>}</CalendarWeeks>
//       </CalendarGrid>
//     </div>
//   </Calendar>
//
// - `day` carries the day marker: the band and the mark read the day's UI SDK
//   state (`data-selected`, `data-today`, `data-outside`, `data-unavailable`,
//   `data-disabled`, the range attributes, `:hover`) through it. The day
//   carries the focus ring; the band and the round fill are inside it, so
//   nothing on the focused element clips.
// - The chevrons turn over under an ancestor `[dir="rtl"]`.
// - Several months (`months > 1`): the root is `root({ months })`, the header
//   `header()` rides over the first caption row (its `heading()` visually
//   hidden; it still names the months for screen readers and announces a
//   change), each grid sits in `month()` under its own `caption()` (hidden
//   from assistive technology: the grid is named by its month already). Stacked
//   (`orientation: 'vertical'`), the first month's `CalendarWeekdays` is
//   `pinnedWeekdays()`, pinned over the stack in the room `months()` keeps
//   at its top, and later months' weekdays are `sharedWeekday()`, visually
//   hidden (still column headers).
// - Week numbers: `gridRow()` holds a `weekNumbers()` column (hidden from
//   assistive technology) and the grid; `weekNumber()` per week.
// - `cellSize`: the day square's side in px, for `day`, `weekday`,
//   `weekNumbers` and `weekNumber`.
// - `detail({ tone })`: a status tone for a day's detail, the fill's text
//   color on a selected day.

export type CalendarStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** How many months show: two or more get a caption each. Default 1. */
	months?: number
	/** Several months side by side (the default) or stacked. */
	orientation?: 'horizontal' | 'vertical'
	/** A day's square side in px; omitted, the control height. */
	cellSize?: number
}

/** A day detail's status tone. */
export type CalendarDetailTone = 'success' | 'warning' | 'danger'

type CalendarPart =
	| 'root'
	| 'header'
	| 'heading'
	| 'nav'
	| 'navIcon'
	| 'months'
	| 'month'
	| 'caption'
	| 'grid'
	| 'gridRow'
	| 'weekNumbers'
	| 'weekNumber'
	| 'weekdays'
	| 'pinnedWeekdays'
	| 'weekday'
	| 'sharedWeekday'
	| 'day'
	| 'band'
	| 'mark'
	| 'detail'
	| 'detailSuccess'
	| 'detailWarning'
	| 'detailDanger'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function calendarStyleList(
	options: CalendarStyleOptions = {},
): Record<CalendarPart, StyleXStyles[]> {
	const several = (options.months ?? 1) > 1
	const stacked = several && options.orientation === 'vertical'
	const cell = options.cellSize ? `${options.cellSize}px` : null
	const weekday = [s.weekday, cell ? s.cellColumn(cell) : null]
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
			several ? s.rootSeveral : null,
		] as StyleXStyles[],
		header: [
			s.header,
			several ? s.headerOver : null,
			stacked ? s.headerOverStacked : null,
		] as StyleXStyles[],
		heading: [s.heading, several ? s.visuallyHidden : null] as StyleXStyles[],
		nav: [
			...buttonStyleList({ variant: 'ghost', iconOnly: true }).root,
			several ? s.navOver : null,
		] as StyleXStyles[],
		navIcon: [s.navIcon] as StyleXStyles[],
		months: [s.months, stacked ? s.monthsStacked : null] as StyleXStyles[],
		month: [s.month],
		caption: [s.caption, stacked ? s.captionStart : null] as StyleXStyles[],
		grid: [s.grid],
		gridRow: [s.gridRow],
		weekNumbers: [
			s.weekNumbers,
			cell ? s.weekNumbersCell(cell) : null,
			stacked ? s.weekNumbersStacked : null,
		] as StyleXStyles[],
		weekdays: [] as StyleXStyles[],
		pinnedWeekdays: [s.pinnedWeekdays] as StyleXStyles[],
		weekNumber: [
			s.weekNumber,
			cell ? s.weekNumberCell(cell) : null,
		] as StyleXStyles[],
		weekday: weekday as StyleXStyles[],
		sharedWeekday: [...weekday, s.weekdaysShared] as StyleXStyles[],
		day: [dayMarker, s.day, cell ? s.cell(cell) : null] as StyleXStyles[],
		band: [s.band] as StyleXStyles[],
		mark: [s.mark] as StyleXStyles[],
		detail: [s.detail],
		detailSuccess: [s.detail, s.detailSuccess],
		detailWarning: [s.detail, s.detailWarning],
		detailDanger: [s.detail, s.detailDanger],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type CalendarPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Calendar look as part functions, one per element of the structure above:
 * `const c = calendarStyle(); <Calendar {...c.root()}>…<CalendarDay
 * value={cell.date} {...c.day()}><span {...c.mark()}>…`
 */
export function calendarStyle(
	options?: CalendarStyleOptions,
): Record<CalendarPart, CalendarPartStyle> {
	const list = calendarStyleList(options)
	const parts = {} as Record<CalendarPart, CalendarPartStyle>
	for (const part of Object.keys(list) as CalendarPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
