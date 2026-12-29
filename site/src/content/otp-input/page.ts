import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'
import Lengths from './examples/lengths'
import lengths from './examples/lengths.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro: `A one-time code: a box per character over one native input, so typing, paste,
autofill (\`autocomplete="one-time-code"\`) and undo work as in any text field.
Name it with a [Field](/docs/field)'s label or \`aria-label\`.`,
	sections: [
		{
			title: 'Basic',
			text: '`groups` arranges the slots, a dash between groups: `[3, 3]` for 123-456. `onValueCommit` fires with a full code.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Length and pattern',
			text: '`maxLength` sets the number of slots (default 6). `pattern` accepts `"digits"` (default), `"letters"`, `"alphanumeric"` or a RegExp.',
			example: { Component: Lengths, code: lengths },
		},
		{
			title: 'Forms',
			text: '`name` submits the code with a native form; with `required`, a partial code is too short. Submit with fewer than four digits.',
			example: { Component: Form, code: form },
		},
		{
			title: 'Invalid, disabled, read-only',
			text: 'In an invalid field every slot rings in danger.',
			example: { Component: States, code: states },
		},
	],
	design: `- Fluid Functionalism has no one-time-code field; Glaze draws one in the field's vocabulary. Each slot is a small field box: the hairline ring, the neutral focus ring on the slot typing goes to, the danger ring while the field is invalid.
- Characters sit centered in tabular figures; an empty active slot shows a blinking caret.
- There is always one slot per character of \`maxLength\`: group counts past it are dropped, and slots the counts leave over form a last group.`,
	api: [
		{
			name: 'OTPInput',
			sdk: 'otp-input',
			props: [
				{
					name: 'groups',
					type: 'readonly number[]',
					description:
						'How the slots are grouped, a dash between groups. Omitted, one group of `maxLength`.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the slots to one size step; omitted, they follow the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the slots.',
				},
			],
		},
	],
}

export default page
