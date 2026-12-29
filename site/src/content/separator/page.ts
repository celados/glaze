import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Decorative from './examples/decorative'
import decorative from './examples/decorative.tsx?code'
import Inset from './examples/inset'
import inset from './examples/inset.tsx?code'
import Strong from './examples/strong'
import strong from './examples/strong.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		"A hairline between groups of content, on UI SDK's Separator. It is FF's divider, the one between menu groups and card rows, as a component of its own.",
	sections: [
		{
			title: 'Basic',
			text: 'A line across its container, announced as a separator.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` runs the full height of its row.',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'Inset',
			text: '`inset` keeps a gap from the ends of the line, for rows inside a card.',
			example: { Component: Inset, code: inset },
		},
		{
			title: 'Decorative',
			text: '`decorative` hides the line from assistive technology when the content already says the groups are separate, as the word *or* does here.',
			example: { Component: Decorative, code: decorative },
		},
		{
			title: 'Strong',
			text: '`strong` draws the full border ink instead of the hairline.',
			example: { Component: Strong, code: strong },
		},
	],
	design: `- The line is 1px of the border ink at 60%, the same hairline as FF's menu and card dividers; \`strong\` takes the full ink.
- A vertical line stretches to its row's height, so it spans a number and its label alike.
- \`inset\` leaves 8px at each end of a horizontal line and 4px at each end of a vertical one.
- Under forced colors the line is drawn in CanvasText, so it never disappears.`,
	api: [
		{
			name: 'Separator',
			sdk: 'separator',
			props: [
				{
					name: 'inset',
					type: 'boolean',
					default: 'false',
					description: 'Keeps one gap from the ends of the line.',
				},
				{
					name: 'strong',
					type: 'boolean',
					default: 'false',
					description: 'The full border ink instead of the 60% hairline.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the line, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: a line has no content.',
				},
			],
		},
	],
}

export default page
