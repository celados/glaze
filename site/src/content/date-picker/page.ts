import type { DocPageData } from '../types'

import Booked from './examples/booked'
import booked from './examples/booked.tsx?code'
import DateSingle from './examples/date'
import DateAndTime from './examples/date-and-time'
import dateAndTime from './examples/date-and-time.tsx?code'
import date from './examples/date.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Invalid from './examples/invalid'
import invalid from './examples/invalid.tsx?code'
import Range from './examples/range'
import range from './examples/range.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		'A date field with a calendar: type a date in the locale\'s order, or open the calendar from the button and pick a day. The value is an ISO date (`"2026-10-21"`), or `[start, end]` in range mode, with no date library needed.',
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Date',
			text: "Opens on the selected day, or today. Pick one and it closes. Typing works too, parsed when you press Enter or leave the field: the locale's order (`10/16/2026`), ISO dates, digits without separators and month names; text that isn't a date stays visible and marks the field invalid. `clearable` adds a clear button while there is a date.",
			example: {
				Component: DateSingle,
				code: date,
				stage: { minHeight: 420, align: 'top' },
			},
		},
		{
			title: 'Range with presets',
			text: 'Pick a start and an end, or a preset. It closes once the end is set; the value stays `null` until both ends are valid, and the preset matching the selection shows pressed. Your app computes relative presets such as the next 7 days.',
			example: {
				Component: Range,
				code: range,
				stage: { minHeight: 460, align: 'top' },
			},
		},
		{
			title: 'Date and time',
			text: 'Glaze\'s date picker holds a date only. For a date and a time range, put two [Time Inputs](/docs/time-input) beside it, a start and an end. A [Date Input](/docs/date-input) with `granularity="minute"` types both in one field.',
			example: {
				Component: DateAndTime,
				code: dateAndTime,
				stage: { minHeight: 420, align: 'top' },
			},
		},
		{
			title: 'Booked days',
			text: "`min`, `max` and `unavailable` reach the calendar inside: booked nights are struck through and a range can't cross them; past days fade. A typed date outside them is invalid too.",
			example: {
				Component: Booked,
				code: booked,
				stage: { minHeight: 460, align: 'top' },
			},
		},
		{
			title: 'Invalid',
			text: "Inside a `Field`, the field's label names the input and its `invalid` turns the box to the danger ring, with `FieldError` under it.",
			example: { Component: Invalid, code: invalid },
		},
		{
			title: 'Disabled and read-only',
			text: '`disabled` dims the box and never opens; `readOnly` opens the calendar but changes nothing.',
			example: { Component: Disabled, code: disabled },
		},
	],
	design: `- The box is the control frame every Glaze field shares: the control height, the shape's input radius, a 1px border and the focus ring. In range mode it holds both inputs with a dash between them, then the clear button and the calendar button.
- The calendar opens 6px under the box, aligned to its start, on the popup surface with 12px of padding and the popup motion; on small touch screens it opens as a sheet.
- The calendar inside is the [Calendar](/docs/calendar)'s: the brand fill on the picked day and a range's ends, the band between them, today semibold, unavailable days struck through.
- Presets are a wrapping row of quiet buttons under the months, 4px apart; the one matching the selection shows pressed.
- Labels come from \`Intl\` in the locale, so dates read \`10/16/2026\` in American English and \`16.10.2026\` in German.`,
	api: [
		{
			name: 'DatePicker',
			sdk: 'date-picker',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						"The input's name where no `Field` labels it; in range mode, the start's.",
				},
				{
					name: 'endLabel',
					type: 'string',
					default: "'End date'",
					description: "The end input's name in range mode.",
				},
				{
					name: 'placeholder',
					type: 'string',
					description: "The input's placeholder; in range mode, the start's.",
				},
				{
					name: 'endPlaceholder',
					type: 'string',
					description: "The end input's placeholder in range mode.",
				},
				{
					name: 'clearable',
					type: 'boolean',
					default: 'false',
					description: 'A clear button in the box while there is a date.',
				},
				{
					name: 'clearLabel',
					type: 'string',
					default: "'Clear date'",
					description: "The clear button's name.",
				},
				{
					name: 'triggerLabel',
					type: 'string',
					description:
						"The calendar button's name; omitted, UI SDK's (it names the chosen date).",
				},
				{
					name: 'previousLabel / nextLabel',
					type: 'string',
					description:
						"The calendar's Previous and Next buttons' names; omitted, UI SDK's.",
				},
				{
					name: 'presets',
					type: '{ label: string; value: DatePickerValue }[]',
					description:
						'Named values under the calendar: one picks its value and closes; the one matching the selection shows pressed.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the box and the panel to one density step; omitted, the size theme.',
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
						"Withheld: Glaze renders the box and the panel. Another structure uses UI SDK's date picker parts directly.",
				},
			],
		},
	],
}

export default page
