import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Bounds from './examples/bounds'
import bounds from './examples/bounds.tsx?code'
import DateAndTime from './examples/date-and-time'
import dateAndTime from './examples/date-and-time.tsx?code'
import Locale from './examples/locale'
import locale from './examples/locale.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro:
		"Type a date one part at a time, in the order the user's language writes it. Use it for dates people know by heart, like a birthday or a booking date; use a [Date Picker](/docs/date-picker) when they need to see a calendar.",
	sections: [
		{
			title: 'Basic',
			text: 'Put it in a `Field` and give it a label: the label names the group, and clicking it focuses the first part. Type digits and each part fills, then moves on; a separator like `/` moves on too, and arrows step a part. Paste a whole date into any part. The value is an ISO date like `"2026-11-02"`, and stays `null` until every part holds something.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Date and time',
			text: '`granularity` set to `"hour"`, `"minute"` or `"second"` adds the time; the value becomes a local date and time like `"2026-11-02T14:30"`. Type A or P in the last part to switch the half of the day. For a time alone, use [Time Input](/docs/time-input).',
			example: { Component: DateAndTime, code: dateAndTime },
		},
		{
			title: 'Min, max and unavailable',
			text: "A date outside `min` and `max`, or one `unavailable` matches (the [Calendar](/docs/calendar)'s matchers), is invalid: the box turns to the danger ring and its form won't submit.",
			example: { Component: Bounds, code: bounds },
		},
		{
			title: 'Locale',
			text: '`locale` sets the order and the separators: day, month and year with dots in German. The value is the same ISO date.',
			example: { Component: Locale, code: locale },
		},
		{
			title: 'Invalid, disabled and read-only',
			text: "A `Field`'s `invalid` draws the danger ring with `FieldError` under it. `disabled` dims the box; `readOnly` keeps it focusable but never changes it.",
			example: { Component: States, code: states },
		},
	],
	design: `- The box is the control frame every Glaze field shares, in its group mode: the control height, the input radius, a 1px border, and the focus ring while any part has focus. A Field's invalid state turns it to the danger ring.
- The parts sit flush, with no gap between them, so the box reads as one field. Each part is a bare input in tabular figures, so digits never shift what follows.
- A part fills with a soft background while it has focus. The text between parts and an empty part's placeholder are muted.
- A disabled box is drawn at half opacity. A Field's success tick sits at the box's end.`,
	api: [
		{
			name: 'DateInput',
			sdk: 'date-input',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the box to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the box, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the parts.',
				},
			],
		},
	],
}

export default page
