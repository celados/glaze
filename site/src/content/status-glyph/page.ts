import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Inline from './examples/inline'
import inline from './examples/inline.tsx?code'

const page: DocPageData = {
	intro:
		'The filled status glyphs [Banner](/docs/banner) and [Toast](/docs/toast) draw, for your own status rows. A solid shape carries the status color at 16 to 20px far better than a 1.5px outline, so the four statuses are filled shapes with the mark cut out in the page color.',
	sections: [
		{
			title: 'Statuses',
			text: 'Info, success and error are circles; warning is a triangle. The shape paints in `currentColor`; `strokeClass` paints the cut-out mark, usually in the page background so it reads as a hole.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Beside text',
			text: 'The glyph is decorative (`aria-hidden`): the words next to it carry the status.',
			example: { Component: Inline, code: inline },
		},
	],
	design: `- Drawn in the component rather than taken from the icon set, so the glyphs stay filled whatever icons the app uses.
- A 24-unit box: a 10.5 radius circle, or a rounded triangle for warning, with the mark stroked at 2.25 with round caps and joins.
- With the mark stroked in the page color, the glyph reads as a cut-out on any surface, light or dark.`,
	api: [
		{
			name: 'StatusGlyph',
			description:
				'Native SVG attributes and handlers land on the `<svg>`; size it with `class` or `style`.',
			props: [
				{
					name: 'status',
					type: "'info' | 'success' | 'warning' | 'error'",
					description: 'Which glyph to draw.',
				},
				{
					name: 'strokeClass',
					type: 'string',
					description:
						'Class of the cut-out mark; give it a `stroke` in the page color.',
				},
			],
		},
	],
}

export default page
