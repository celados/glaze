import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Changing from './examples/changing'
import changing from './examples/changing.tsx?code'
import Colors from './examples/colors'
import colors from './examples/colors.tsx?code'
import Format from './examples/format'
import format from './examples/format.tsx?code'

const page: DocPageData = {
	intro:
		'A measurement within a known range: storage used, a quota, a battery. It is not a task in progress, so it never runs indeterminate; for that use [Progress](/docs/progress). Screen readers hear it as a `meter`, with its label and value.',
	sections: [
		{
			title: 'Basic',
			text: 'The label and the value share a row above the capsule. `value` is clamped to `min`–`max` (0–100 by default).',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Colors',
			text: "`color` takes a status, `gray` or an imported brand bundle; omitted, the fill follows the region's brand. Pick it from the reading when a level means something, as a quota near its end does.",
			example: { Component: Colors, code: colors },
		},
		{
			title: 'Range and format',
			text: '`format` takes Intl options or a function for the visible value; `getValueLabel` writes what screen readers hear.',
			example: { Component: Format, code: format },
		},
		{
			title: 'Changing value',
			text: 'The app holds the reading; the fill slides to each new one on a spring.',
			example: { Component: Changing, code: changing },
		},
	],
	design: `- Progress's capsule: 6px tall, the ink at 15%, with a full-size fill in the solid accent slid in from the start, never scaled.
- A new reading slides the fill on the moderate spring (0.16s, no bounce); reduced motion moves it at once.
- The value is muted and tabular at the end of the label row, so changing digits never shift the label.
- Right to left, the fill starts at the right.`,
	api: [
		{
			name: 'Meter',
			sdk: 'meter',
			props: [
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The fill's accent. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the fill.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the meter to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the root, composed after Glaze's. Every part takes `styles` too.",
				},
			],
		},
	],
}

export default page
