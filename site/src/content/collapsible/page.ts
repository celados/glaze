import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Highlight from './examples/highlight'
import highlight from './examples/highlight.tsx?code'

const page: DocPageData = {
	intro:
		'One disclosure: a row that shows and hides a panel. It is the trigger row and panel of ThinkingSteps on their own; for several related rows use [Accordion](/docs/accordion).',
	sections: [
		{
			title: 'Basic',
			text: 'The row fills on hover, the chevron turns, and the panel springs open to its content.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Highlight',
			text: 'What an open disclosure tints: `trigger` (the default) tints the open row while it is hovered, `item` paints the row and its panel as one block while open, `none` keeps only the hover fill.',
			example: { Component: Highlight, code: highlight },
		},
		{
			title: 'Controlled',
			text: '`open` and `onOpenChange(open, details)` hold the state; a `controller` from `createCollapsibleController()` opens, closes or toggles it from anywhere. `onOpenChangeComplete(open)` fires once the motion has finished.',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- The panel's height runs to its measured height on the fast spring (0.08s) and back on the 0.06s exit tween, with the opacity leading so the text dissolves before the clip edge reaches it.
- The chevron points to the line's end and turns 90° toward the panel on the fast spring.
- The hover fill fades in on the color fade (80ms) and out on the fast exit, for a mouse only; the open tints fade in over 120ms and out on the moderate exit tween.
- Reduced motion lands the height at once and keeps the fades.
- Find in page can open a closed panel (\`hiddenUntilFound\`).`,
	api: [
		{
			name: 'Collapsible',
			sdk: 'collapsible',
			props: [
				{
					name: 'highlight',
					type: "'trigger' | 'item' | 'none'",
					default: "'trigger'",
					description:
						'What an open disclosure tints: the row while hovered, the row and panel as one block, or nothing beyond the hover fill.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins it to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'flush',
					type: 'boolean',
					default: 'false',
					description:
						'Removes horizontal padding from both the trigger and the panel body so their content aligns flush with surrounding copy.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CollapsibleTrigger',
			sdk: 'collapsible',
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The row's text; it names the button.",
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze renders the label and the chevron. Free-form content uses `@ui-sdk/solid/collapsible` directly.',
				},
			],
		},
		{
			name: 'CollapsiblePanel',
			sdk: 'collapsible',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel (a layout of your own: width, grid, padding), composed after Glaze's.",
				},
			],
		},
	],
}

export default page
