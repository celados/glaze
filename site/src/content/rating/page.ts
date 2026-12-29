import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'
import Half from './examples/half'
import half from './examples/half.tsx?code'
import Max from './examples/max'
import max from './examples/max.tsx?code'
import ReadOnly from './examples/read-only'
import readOnly from './examples/read-only.tsx?code'

const page: DocPageData = {
	intro: `A score from a row of stars, whole or half. The pointer previews the score
before the press; the row is one tab stop, and the arrow keys change the score.
Name it with \`aria-label\`.`,
	sections: [
		{
			title: 'Basic',
			text: '`value` and `onValueChange` hold the score; `null` is no score.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Half stars',
			text: '`step={0.5}` makes each half of a star its own choice.',
			example: { Component: Half, code: half },
		},
		{
			title: 'Read-only',
			text: 'Read-only, it shows any score (an average of 4.2) as one image named by `getValueLabel`.',
			example: { Component: ReadOnly, code: readOnly },
		},
		{
			title: 'Disabled',
			text: 'Dimmed, out of the tab order, unchanged.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'More stars',
			text: '`max` sets the number of stars; `getValueLabel` names each score.',
			example: { Component: Max, code: max },
		},
		{
			title: 'Forms',
			text: '`name` submits the score with a native form, `required` blocks an empty one, and a reset restores `defaultValue`.',
			example: { Component: Form, code: form },
		},
		{
			title: 'Color',
			text: 'The fill follows the region\'s brand; `color="warning"` is gold.',
			example: { Component: Color, code: color },
		},
	],
	design: `- Fluid Functionalism has no rating; Glaze draws one in its vocabulary: Lucide's star shape, filled in the accent up to the score over the hairline ink.
- Each star is one paint layer under a star-shaped mask, filled by a two-stop gradient up to the score, so a half star (or 4.2 read-only) is the same star, part filled. The fill follows the pointer's preview.
- In right-to-left text the stars fill from the right.`,
	api: [
		{
			name: 'Rating',
			sdk: 'rating',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the stars to one size step; omitted, they follow the size theme.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The fill's accent: `'warning'` for gold. Omitted, the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the fill.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the star.',
				},
			],
		},
	],
}

export default page
