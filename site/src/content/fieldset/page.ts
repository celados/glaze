import type { DocPageData } from '../types'

import Address from './examples/address'
import address from './examples/address.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Nested from './examples/nested'
import nested from './examples/nested.tsx?code'

const page: DocPageData = {
	intro: `A named group of [fields](/docs/field): a frameless native \`<fieldset>\` and
its legend. A \`FieldDescription\` right under the legend describes the whole
set. Keep \`FieldLegend\` the set's first child.`,
	sections: [
		{
			title: 'Basic',
			text: 'The legend names the set and the description describes it; a `FieldGroup` spaces the fields inside.',
			example: { Component: Address, code: address },
		},
		{
			title: 'Disabled',
			text: '`disabled` disables every control inside (but those in its legend) and leaves their values out of the form; the legend dims once.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Nested',
			text: '`variant="label"` gives the legend the field label\'s look, for a set inside a group of fields. Here it names the checkbox group inside.',
			example: { Component: Nested, code: nested },
		},
	],
	design: `- Fluid Functionalism's fields are frameless, so the set is too: the native \`<fieldset>\` without its border, padding or margin.
- The legend sits flush with the field labels: a semibold subtitle in the text color, or with \`variant="label"\` the field label's own muted look.
- The legend lays out as the set's first line, with its margin under it.
- While the set is disabled the legend dims once; every control inside dims itself.`,
	api: [
		{
			name: 'FieldSet',
			sdk: 'field',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the set to one size step; omitted, the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
		{
			name: 'FieldLegend',
			sdk: 'field',
			props: [
				{
					name: 'variant',
					type: "'title' | 'label'",
					default: "'title'",
					description:
						"`title`: a subtitle in the text color. `label`: the field label's look, for a set inside a group of fields.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
