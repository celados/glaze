import type { DocPageData } from '../types'

import Booked from './examples/booked'
import booked from './examples/booked.tsx?code'
import DayDetail from './examples/day-detail'
import dayDetail from './examples/day-detail.tsx?code'
import Locale from './examples/locale'
import locale from './examples/locale.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import Range from './examples/range'
import range from './examples/range.tsx?code'
import Single from './examples/single'
import single from './examples/single.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'
import Stacked from './examples/stacked'
import stacked from './examples/stacked.tsx?code'
import WeekNumbers from './examples/week-numbers'
import weekNumbers from './examples/week-numbers.tsx?code'
import Weekdays from './examples/weekdays'
import weekdays from './examples/weekdays.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		'Dates are ISO strings such as `"2026-10-16"`, with no time or time zone attached, and no date library is needed: a date for `"single"`, a sorted list for `"multiple"`, `[start, end]` for `"range"`, or `null`. Names and labels come from `Intl` in the page\'s locale.',
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Single',
			text: 'Click a day, or arrow to it and press `Enter`. `PageUp` and `PageDown` change the month.',
			example: { Component: Single, code: single, stage: { minHeight: 360 } },
		},
		{
			title: 'Range',
			text: '2 months, one hover. Pick a start, then move: the band follows the pointer across the month break. `onValueChange` runs once both ends are picked; `pageBy="page"` turns both months at once.',
			example: { Component: Range, code: range, stage: { minHeight: 360 } },
		},
		{
			title: 'Stacked months',
			text: '`orientation="vertical"` stacks the months under one weekday row, each with its own caption.',
			example: { Component: Stacked, code: stacked },
		},
		{
			title: 'Booked and unavailable',
			text: "Booked days (`unavailable`) are struck through and a range can't cross them. Past days (before `min`) only fade. Unavailable days stay focusable, so keyboard users hear them.",
			example: { Component: Booked, code: booked, stage: { minHeight: 360 } },
		},
		{
			text: '`unavailable` takes ISO dates, `{ from, to }`, `{ before }`, `{ after }`, `{ weekday: [0, 6] }` or a function. Weekends here:',
			title: 'Weekdays only',
			example: {
				Component: Weekdays,
				code: weekdays,
				stage: { minHeight: 360 },
			},
		},
		{
			title: 'Cell size',
			text: "`cellSize` sets the cell in px; the numbers keep their size. `dayDetail` puts a line under each number, a price here, and needs the room of a taller cell. It takes a tone too: good deals show green. It is drawn only: the day's accessible name stays its date.",
			example: {
				Component: DayDetail,
				code: dayDetail,
				stage: { minHeight: 420 },
			},
		},
		{
			title: 'Week numbers',
			text: 'ISO week numbers in a muted column, with weeks starting on Monday (`weekStartsOn={1}`).',
			example: {
				Component: WeekNumbers,
				code: weekNumbers,
				stage: { minHeight: 360 },
			},
		},
		{
			title: 'Multiple',
			text: 'With `mode="multiple"`, presses toggle dates and the value is a sorted list.',
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Sizes and weeks',
			text: '`size="compact"` pins the smaller density step. `showOutsideDays={false}` hides the neighbouring months\' days, and `fixedWeeks` always shows six weeks, so the calendar keeps its height.',
			example: { Component: Sizes, code: sizes },
		},
		{
			title: 'Language',
			text: '`locale` sets the month and weekday names and the first day of the week (Monday here). Name the Previous and Next buttons for languages UI SDK has no words for.',
			example: { Component: Locale, code: locale },
		},
	],
	design: `- Each day is a square the control height (36px default, 28px compact); the month heading is semibold between two quiet chevrons, and weekday initials are muted.
- The selected day, and a range's two ends, are a solid fill in the brand's primary color (ink when the brand has none), at the regular weight: selection never changes a day's weight.
- Today is semibold. Days outside the month and days you can't pick are muted; unavailable days are also struck through.
- The range is one band across the cells: from the start cell's center, full width in the middle, to the end cell's center, in the active tint. While the end is being picked, the proposed stretch under the pointer or the focus is the lighter hover tint.
- Hovering a day (mouse only) fills it with the hover tint; colors change on the color-fade timing.
- The focus ring is a 2px brand outline on the focused day.
- With several months each one carries its own caption, centered over its grid side by side, at its start when stacked; Previous and Next sit at the ends of the caption row.
- Side by side months sit 24px apart and wrap under each other when the container is narrow; stacked months share the first month's weekday row.
- Week numbers sit in a muted column three quarters of a cell wide.
- \`dayDetail\` sits 2px under the number at the micro size, 70% opaque (a toned detail at full strength in its status color), and takes the fill's text color on a selected day.`,
	api: [
		{
			name: 'Calendar',
			sdk: 'calendar',
			props: [
				{
					name: 'dayDetail',
					type: "(date: string) => string | { text: string; tone?: 'success' | 'warning' | 'danger' } | undefined",
					description:
						"A short detail under a day's number (a price, a count of slots): the text for the ISO date, `{ text, tone }` to color it, or nothing. Drawn only; the day's name stays its date.",
				},
				{
					name: 'orientation',
					type: "'horizontal' | 'vertical'",
					default: "'horizontal'",
					description:
						'Several `months` side by side (wrapping when narrow) or stacked under one weekday row.',
				},
				{
					name: 'cellSize',
					type: 'number',
					description:
						"A day's square side in px; omitted, the control height (36, 28 compact).",
				},
				{
					name: 'weekNumbers',
					type: 'boolean',
					default: 'false',
					description:
						'ISO week numbers in a muted column before each week. Drawn only: screen readers do not hear them.',
				},
				{
					name: 'previousLabel',
					type: 'string',
					description:
						'The Previous button\'s name; omitted, UI SDK\'s ("Previous month", in the locale where UI SDK has one).',
				},
				{
					name: 'nextLabel',
					type: 'string',
					description: "The Next button's name; omitted, UI SDK's.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the calendar to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: Glaze renders the header and a grid per month (`months`). Another structure uses UI SDK's calendar parts directly.",
				},
			],
		},
	],
}

export default page
