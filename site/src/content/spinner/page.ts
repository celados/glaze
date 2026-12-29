import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import ButtonExample from './examples/button'
import buttonCode from './examples/button.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'

const page: DocPageData = {
	intro:
		'An indeterminate loading glyph: the Button\'s loading state on its own. It follows the text color, so it fits on any surface and in any status. It is a `status` named "Loading" by default.',
	sections: [
		{
			title: 'Basic',
			text: 'Omitted, `size` follows the density theme: the box is the control height, with the glyph at icon size centered in it, as the Button draws it.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Size and color',
			text: "`size` sets the box in px and the glyph fills it; `strokeWidth` (1.5 by default, in the glyph's 16-unit box) thins it out at larger sizes. Color comes from the text color.",
			example: { Component: Sizes, code: sizes },
		},
		{
			title: 'In a button',
			text: "A busy `button()` draws this glyph itself: under `aria-busy` (UI SDK's `Button` sets it while its `onClick` Promise runs) the label fades in place for its width and the spinner paints over it. No `Spinner` goes inside a button.",
			example: { Component: ButtonExample, code: buttonCode },
		},
	],
	design: `- Two arcs on one eased lap per second. They stretch while turning fast and shrink back into two dots as they settle.
- The dashes sit at 25% and 75% of the path, so neither crosses its start, with round caps.
- Reduced motion slows the lap to twice its length rather than stopping it: a stopped spinner would read as stuck.
- The glyph inherits \`currentColor\`, so it matches the text it replaces.`,
	api: [
		{
			name: 'Spinner',
			description:
				'Native attributes and handlers land on the status `<span>`.',
			props: [
				{
					name: 'size',
					type: 'number',
					description:
						"Glyph box in px, the glyph filling it. Omitted, the box follows the density theme's control height with the glyph at icon size.",
				},
				{
					name: 'strokeWidth',
					type: 'number',
					default: '1.5',
					description: "Stroke width in the glyph's 16-unit box.",
				},
				{
					name: 'density',
					type: "'default' | 'compact'",
					description:
						'Pins the density step that sizes the box when `size` is omitted.',
				},
				{
					name: 'label',
					type: 'string | false',
					default: "'Loading'",
					description:
						'Accessible name of the status. `false` makes the spinner decorative (the busy state is announced elsewhere, e.g. `aria-busy` on a button).',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the box, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
