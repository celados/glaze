import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Description from './examples/description'
import description from './examples/description.tsx?code'
import Group from './examples/group'
import group from './examples/group.tsx?code'
import Labeled from './examples/labeled'
import labeled from './examples/labeled.tsx?code'
import Parent from './examples/parent'
import parent from './examples/parent.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro: `A hairline square that darkens on hover and a check that draws itself. On its
own in a [Field](/docs/field), the field's label names it and its description
and error describe it; with a \`label\` it is a row of its own; in a
\`CheckboxGroup\` the rows share one value.`,
	sections: [
		{
			title: 'Basic',
			text: 'In a horizontal `Field`, the `FieldLabel` names the square and pressing the label toggles it.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With a description',
			example: { Component: Description, code: description },
		},
		{
			title: 'Invalid and disabled',
			text: '`invalid` on the field tints the unchecked square red and shows the error; `disabled` dims it. A `required` checkbox marks its label.',
			example: { Component: States, code: states },
		},
		{
			title: 'Labeled rows',
			text: 'With a `label` the square and its text are one `<label>` row that lights on hover and takes the checked tint. `defaultChecked="indeterminate"` draws a dash; a press checks it.',
			example: { Component: Labeled, code: labeled },
		},
		{
			title: 'Group',
			text: '`CheckboxGroup` holds `CheckboxItem` rows and their shared `value`. Contiguous checked rows merge into one rounded block, and the arrow keys move between rows. Give each row its `index`.',
			example: { Component: Group, code: group },
		},
		{
			title: 'Select all',
			text: 'A `parent` row checks or unchecks every enabled row and is mixed while some are checked; `allValues` lists them. A disabled row keeps its state.',
			example: { Component: Parent, code: parent },
		},
	],
	design: `- The square is 16px (14px compact) with a 1.5px border at a 5px corner (4px compact), so a lone checkbox and a group row read as one family.
- Checked, the border goes transparent: unbranded, the drawn check alone marks the state; under a brand the box fills with the brand color and the check takes its contrast color.
- The check draws itself over 0.08s ease-out and retracts faster, over 0.04s ease-in. A box checked at mount does not animate.
- Hover darkens an unchecked border, and so does hovering the Field row it sits in, so the label is part of the target. Invalid tints only the unchecked border red; disabled dims to 50%.
- Space toggles, as the ARIA checkbox pattern says; inside a choice card (a \`FieldLabel\` around a whole \`Field\`) Enter toggles too, because the card reads as an option to pick. A plain checkbox leaves Enter to submit its form.
- In a group, contiguous checked rows merge into one rounded selection block. Checking a row that bridges two runs plays a merge: both inner edges glide to the bridging row's midpoint on the \`moderate\` spring (0.16s, critically damped) and the corners straighten, trailing by 0.07s; unchecking a middle row plays the inverse.
- A row's label changes weight 400 → 550 and muted → foreground over 80ms, with an invisible semibold copy reserving the width so nothing shifts.
- Arrow keys move focus between a group's rows and wrap; Home and End jump. The focus ring is one shared rect that springs between rows, only on keyboard focus.`,
	api: [
		{
			name: 'Checkbox',
			sdk: 'checkbox',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'Visible label: the square and the text sit in one `<label>` row that lights on hover and takes the checked tint. Omit it for the square alone, named by a `Field`, `aria-label` or an outside label.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the checkbox to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description: "The accent. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the solid fill and text.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the square, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the marks.',
				},
			],
		},
		{
			name: 'CheckboxGroup',
			sdk: 'checkbox',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins the rows to one size step.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description: "The accent. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the solid fill and text.',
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
			name: 'CheckboxItem',
			sdk: 'checkbox',
			description:
				"UI SDK's `Checkbox` props: `value` joins the group's value, `parent` checks the group.",
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The row's text; it names the checkbox.",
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
