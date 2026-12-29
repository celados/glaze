import type { Meta } from 'storybook-solidjs-vite'

import {
	CalendarBooked,
	CalendarBounds,
	CalendarCellSize,
	CalendarCompact,
	CalendarController,
	CalendarDayDetail,
	CalendarDisabled,
	CalendarLocale,
	CalendarMultiple,
	CalendarRange,
	CalendarSingle,
	CalendarStacked,
	CalendarTwoMonths,
	CalendarWeekNumbers,
} from './calendar-cases'
import { CalendarComposed } from './calendar-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Calendar states with Glaze's look
// (stories/fluid/calendar-cases.tsx).
const meta = { title: 'Fluid/Calendar' } satisfies Meta

export default meta

/** One date. */
export const Single = reviewStory(() => <CalendarSingle />, {
	case: 'calendar-single',
})
/** A range: the band between its ends. */
export const Range = reviewStory(() => <CalendarRange />, {
	case: 'calendar-range',
})
/** Two months side by side. */
export const TwoMonths = reviewStory(() => <CalendarTwoMonths />, {
	case: 'calendar-two-months',
})
/** Several dates. */
/** `orientation="vertical"`: stacked months, one caption each. */
export const Stacked = reviewStory(() => <CalendarStacked />, {
	case: 'calendar-stacked',
})
/** `cellSize` with a toned day detail. */
export const CellSize = reviewStory(() => <CalendarCellSize />, {
	case: 'calendar-cell-size',
})
/** ISO week numbers, Monday first. */
export const WeekNumbers = reviewStory(() => <CalendarWeekNumbers />, {
	case: 'calendar-week-numbers',
})
export const Multiple = reviewStory(() => <CalendarMultiple />, {
	case: 'calendar-multiple',
})
/** Booked (unavailable) days. */
export const Booked = reviewStory(() => <CalendarBooked />, {
	case: 'calendar-booked',
})
/** A price under each day. */
export const DayDetail = reviewStory(() => <CalendarDayDetail />, {
	case: 'calendar-day-detail',
})
/** Compact, and without outside days. */
export const Compact = reviewStory(() => <CalendarCompact />, {
	case: 'calendar-compact',
})
/** `min` and `max`. */
export const Bounds = reviewStory(() => <CalendarBounds />, {
	case: 'calendar-bounds',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <CalendarDisabled />, {
	case: 'calendar-disabled',
})
/** `controller` from `createCalendarController()`. */
export const Controller = reviewStory(() => <CalendarController />, {
	case: 'calendar-controller',
})
/** German, and right to left. */
export const Locale = reviewStory(() => <CalendarLocale />, {
	case: 'calendar-locale',
})
/**
 * Composed from the layers: a calendar from `primitives/calendar` and
 * `stylex/calendar` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <CalendarComposed />, {
	case: 'calendar-composed',
	name: 'Composed from the layers',
})
