import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'
import NewPassword from './examples/new-password'
import newPassword from './examples/new-password.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro: `A password field with a show/hide toggle. \`PasswordInput\` is the box and holds
the form options (\`name\`, \`required\`, \`autoComplete\`); \`PasswordInputControl\`
is the field, \`PasswordInputToggle\` the eye at the box's end. Submitting the
form hides a shown password again.`,
	sections: [
		{
			title: 'Basic',
			text: 'In a [Field](/docs/field), the label names the password and the description describes it.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'New password',
			text: '`autoComplete="new-password"` when the user creates one; `defaultVisible` shows it at first.',
			example: { Component: NewPassword, code: newPassword },
		},
		{
			title: 'Sign-in form',
			text: "`required` blocks an empty password. `FieldLabel`'s `action` puts a \"Forgot password?\" link on the label's row, outside the field's name.",
			example: { Component: Form, code: form },
		},
		{
			title: 'Invalid, disabled, read-only',
			text: 'Read-only, the toggle still shows the password.',
			example: { Component: States, code: states },
		},
	],
	design: `- The box is the shared field frame: a hairline ring, the hover fill, the neutral focus ring, the danger ring while invalid. A press on its padding focuses the field.
- The toggle is a quiet glyph button at the box's end: an eye, struck through while the password shows. Its name stays "Show password" in both states; \`aria-pressed\` tells which.
- A pointer press on the toggle keeps the caret in the field. The browser's own reveal button is hidden.`,
	api: [
		{
			name: 'PasswordInput',
			sdk: 'password-input',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the box to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
				{
					name: 'render',
					type: '—',
					description:
						'Withheld: Glaze renders the root as the field box. A root of another element uses `@celados/glaze/primitives/password-input`.',
				},
			],
		},
		{
			name: 'PasswordInputToggle',
			sdk: 'password-input',
			props: [
				{
					name: 'aria-label',
					type: 'string',
					default: "'Show password'",
					description: 'The same in both states.',
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze draws the eye.',
				},
			],
		},
	],
}

export default page
