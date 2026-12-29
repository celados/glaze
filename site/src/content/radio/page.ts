import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'

const page: DocPageData = {
	intro: `A radio group with fluid hover and animated selection: \`RadioGroup\` holds the
value, each \`Radio\` is a row with its circle and label. Name the group with
\`aria-label\`, \`aria-labelledby\` or a [Field](/docs/field).`,
	sections: [
		{
			title: 'Basic',
			text: '`value` and `onValueChange` hold the choice. Give each row its `index`: it orders the hover and the keyboard ring.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Disabled',
			text: 'A disabled radio is skipped by the arrows; `disabled` on the group disables every row. `readOnly` keeps it focusable and submitted, never changed.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Forms',
			text: '`name` submits the checked value with a native form, `required` blocks an empty group, and a reset returns to `defaultValue`.',
			example: { Component: Form, code: form },
		},
		{
			title: 'Color',
			text: "The dot follows the region's brand; `color` picks a status, `gray` or an imported brand bundle.",
			example: { Component: Color, code: color },
		},
	],
	design: `- The selected-row background is one shared layer that springs (\`moderate\`, 0.16s, critically damped) from the old row to the new one instead of fading out and in per row.
- The dot pops in on the \`fast\` spring from 30% scale and exits shrinking over 0.04s; a group checked at mount skips the entrance. Reduced motion keeps the fade and drops the pop.
- When selected, the circle's 1.5px border turns transparent, so the dot alone marks the state; hover darkens the border. The circle is 16px (14px compact) with an 8px (7px) dot.
- The label turns semibold on selection only, and its color shifts muted → foreground on selection or hover; an invisible semibold copy reserves the width so nothing shifts.
- Arrow keys move focus and select in one step, wrapping at the ends. The selected row is the tab stop; with no selection the first row takes it.
- The focus ring is one rect that springs between rows on the \`fast\` spring, only on keyboard focus.`,
	api: [
		{
			name: 'RadioGroup',
			sdk: 'radio',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the group to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The dot's accent. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the dot.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the group, composed after Glaze's.",
				},
			],
		},
		{
			name: 'Radio',
			sdk: 'radio',
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The row's text; it names the radio.",
				},
				{
					name: 'index',
					type: 'number',
					description:
						"The row's position in the group (hover and focus order).",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the row.',
				},
			],
		},
	],
}

export default page
