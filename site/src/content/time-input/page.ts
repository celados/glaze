import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Bounds from './examples/bounds'
import bounds from './examples/bounds.tsx?code'
import Clock from './examples/clock'
import clock from './examples/clock.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro:
		'Type a time of day one part at a time, on the locale\'s clock. The value is always a 24-hour time like `"14:30"`, whatever the clock shows.',
	sections: [
		{
			title: 'Basic',
			text: 'Name it with a `Field` label or `aria-label`. Digits fill a part and move on, arrows step it, and A or P picks the half of the day. The value stays `null` until every part holds something.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Clock and seconds',
			text: '`hourCycle` picks a 12- or 24-hour clock over the locale\'s; `granularity="second"` adds seconds, `"hour"` shows the hour alone. All three below submit 24-hour values.',
			example: { Component: Clock, code: clock },
		},
		{
			title: 'Min and max',
			text: '`min` and `max` take times like `"09:00"`. A time outside them is invalid: the box turns to the danger ring and its form won\'t submit.',
			example: { Component: Bounds, code: bounds },
		},
		{
			title: 'Disabled and read-only',
			example: { Component: States, code: states },
		},
	],
	design: `- The box is the control frame every Glaze field shares, in its group mode: the control height, the input radius, a 1px border, and the focus ring while any part has focus. A Field's invalid state turns it to the danger ring.
- The parts sit flush, with no gap between them, so the box reads as one field. Each part is a bare input in tabular figures, so digits never shift what follows.
- A part fills with a soft background while it has focus. The text between parts and an empty part's placeholder are muted.
- A disabled box is drawn at half opacity. A Field's success tick sits at the box's end.`,
	api: [
		{
			name: 'TimeInput',
			sdk: 'time-input',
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
