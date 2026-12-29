// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/format.ts at 9bdabac.
// Shared formatters (same output as bklit's chart-formatters).
/** Formats a `Date` as short month and day in US English (e.g. `"Jan 5"`). */
export const shortDateFmt = /* @__PURE__ */ new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
})
/** Formats a `Date` with weekday, short month and day in US English (e.g. `"Mon, Jan 5"`). */
export const weekdayDateFmt = /* @__PURE__ */ new Intl.DateTimeFormat('en-US', {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
})
const intFormat = /* @__PURE__ */ new Intl.NumberFormat('en-US')
/** Formats a number with US-English thousands grouping (e.g. `"1,234"`). */
export const intFmt: Intl.NumberFormat['format'] = (value) =>
	intFormat.format(value)
