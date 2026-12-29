import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		'A segmented control picks one value from a few options, like List and Grid. It is a radio group to assistive technology, with one tab stop; when the options switch panels of content, use [Tabs](/docs/tabs). Name it with `aria-label` or a `Field`.',
	sections: [
		{
			title: 'Basic',
			text: '`value` and `onValueChange` hold the choice; arrows move it and the pill follows.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With icons',
			text: '`icon` puts a glyph before the label, out of the accessible name.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Disabled',
			text: 'A disabled item is skipped by the arrows; `disabled` on the control turns all of it off.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` stacks the items in a column; Up and Down move the choice.',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'In a form',
			text: '`name` submits the checked value with the form, and a reset restores `defaultValue`.',
			example: { Component: Form, code: form },
		},
	],
	design: `- A muted track holds the items; the checked one sits on a pill (a soft shadow, no ring; a hairline edge in dark) that slides to it on the \`moderate\` spring. Reduced motion places it without the travel.
- Items are one segment high (28px, 24px compact) inside 4px of track padding (2px compact).
- Labels are muted at rest and turn foreground on hover, focus and while checked, and semibold while checked. A hidden semibold copy reserves the checked width, so the pill never jumps and neighbours never shift.
- Hover answers a mouse only; forced colors draw the pill as a system outline.`,
	api: [
		{
			name: 'SegmentedControl',
			sdk: 'segmented-control',
			description: 'Glaze renders the indicator before the items.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the control to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the track, composed after Glaze's.",
				},
			],
		},
		{
			name: 'SegmentedControlItem',
			sdk: 'segmented-control',
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The item's text; it names the radio.",
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph, out of the accessible name.',
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze lays out the item. Free-form content uses the primitive.',
				},
			],
		},
	],
}

export default page
