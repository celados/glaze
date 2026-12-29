import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Button from './examples/button'
import buttonCode from './examples/button.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Field from './examples/field'
import field from './examples/field.tsx?code'
import Invalid from './examples/invalid'
import invalid from './examples/invalid.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'
import Textarea from './examples/textarea'
import textarea from './examples/textarea.tsx?code'
import Types from './examples/types'
import types from './examples/types.tsx?code'

const page: DocPageData = {
	intro: `The text-entry look as a style function: \`input()\` returns \`class\` and
\`style\` to spread on your own \`<input>\` or \`<textarea>\`. It is the very
look [Field](/docs/field)'s \`FieldControl\` wears, so an app's own input and a
Glaze field match. In a form, prefer \`FieldControl\`: it adds the label,
description, errors and validation. The element owns its semantics: \`type\`,
\`name\`, \`aria-invalid\`, \`disabled\` and an accessible name.`,
	sections: [
		{
			title: 'Basic',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With Field',
			text: 'In a form, [Field](/docs/field) draws the label, the description and the errors around the same box: `FieldControl` wears `input()`.',
			example: { Component: Field, code: field },
		},
		{
			title: 'Invalid',
			text: 'An invalid field gives its control `aria-invalid="true"`, which takes the red ring; focus still wins while the value is being fixed. On your own `<input>`, set `aria-invalid` yourself.',
			example: { Component: Invalid, code: invalid },
		},
		{
			title: 'Disabled',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Types',
			text: 'The element keeps its `type`: the same look on a password, a number and a file input.',
			example: { Component: Types, code: types },
		},
		{
			title: 'With a button',
			text: 'Extra StyleX styles compose after the recipe: here the input grows to fill the row. For numbers, passwords and codes use [NumberInput](/docs/number-input), [PasswordInput](/docs/password-input) and [OTPInput](/docs/otp-input).',
			example: { Component: Button, code: buttonCode },
		},
		{
			title: 'Sizes and shapes',
			text: '`size` and `shape` pin one step of the size and shape themes, as on [Button](/docs/button).',
			example: { Component: Sizes, code: sizes },
		},
		{
			title: 'Textarea',
			text: '`multiline` is the same look on a `<textarea>`: it grows with its content from three lines to ten, then scrolls; a browser without `field-sizing` keeps the minimum and scrolls.',
			example: { Component: Textarea, code: textarea },
		},
	],
	design: `- The frame copies the Select trigger: a hairline border that never moves at rest, the size step's height (36px, 28px compact) and body text, so an input and a Select side by side match to the pixel.
- Hover adds the hover fill; focus darkens the border to a neutral foreground/40 instead of an accent ring, and wins over \`aria-invalid\`'s red while the value is being fixed.
- On touch screens the text steps up to 16px inside the same height, so iOS Safari never zooms on focus.
- The textarea's vertical padding puts its first line exactly where an input's text sits, so a textarea under an input starts on the same line offset. Its height runs from three lines to ten with no resize handle.
- A pill shape steps a textarea down to the merged radius, because a full pill radius on a tall box reads as a blob.`,
	api: [
		{
			name: 'input(options?, ...styles)',
			description:
				'The text-entry look as spreadable `class` and `style`. Extra StyleX styles (or a `stylex.createTheme` theme) compose after the recipe and win conflicts.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins one size step; omitted, the size theme applies.',
				},
				{
					name: 'shape',
					type: "'none' | 'small' | 'rounded' | 'large' | 'pill' | 'sharp'",
					description: 'Pins the corners; omitted, the shape theme applies.',
				},
				{
					name: 'multiline',
					type: 'boolean',
					default: 'false',
					description:
						'For a `<textarea>`: it grows with its content from three lines to ten, then scrolls.',
				},
			],
		},
	],
}

export default page
