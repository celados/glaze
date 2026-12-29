import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Field from './examples/field'
import field from './examples/field.tsx?code'
import Locked from './examples/locked'
import locked from './examples/locked.tsx?code'
import SelectFirst from './examples/select-first'
import selectFirst from './examples/select-first.tsx?code'

const page: DocPageData = {
	intro: `A text field holding tokens (people, files, tags) beside the text. The value is
an array of strings and tokens (\`{ type, value, label }\`); \`toText\` turns it
into plain text. \`TokenInput\` holds the value and \`TokenInputEditor\` is the
field box; a \`TriggerMenu\` (\`@celados/glaze/trigger-menu\`) inside suggests tokens as you
type.`,
	sections: [
		{
			title: 'Basic',
			text: 'Type `@` to mention someone: the Trigger Menu suggests people and inserts the pick as a token. Backspace removes a token whole. `tokenIcon` gives a token a glyph by its type.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Select before delete',
			text: '`tokenDeletion="select"`: the first Backspace selects the token, the second removes it.',
			example: { Component: SelectFirst, code: selectFirst },
		},
		{
			title: 'In a Field',
			text: "A [Field](/docs/field)'s label names the editor. A controller inserts or clears tokens from outside.",
			example: { Component: Field, code: field },
		},
		{
			title: 'Read-only and disabled',
			text: 'Tokens keep their text and lose the remove glyph.',
			example: { Component: Locked, code: locked },
		},
	],
	design: `- The editor is the shared field box: the hairline, the hover fill, the neutral focus ring, the invalid ring and the disabled look. It grows a line at a time from one line to eight, then scrolls.
- A token is the tag chip: ringed while selected, faint while pending, dashed while unresolved.
- The placeholder shows while the editor is empty.`,
	api: [
		{
			name: 'TokenInput',
			sdk: 'token-input',
			props: [
				{
					name: 'tokenIcon',
					type: '(token: Token) => IconComponent | undefined',
					description:
						'A glyph for a token, by its type (a file, a person); none by default.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the field to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'renderToken',
					type: '—',
					description:
						'Withheld: Glaze draws each token (its label, an optional glyph, a remove glyph).',
				},
			],
		},
		{
			name: 'TokenInputEditor',
			sdk: 'token-input',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the editor, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
