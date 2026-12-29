import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Data from './examples/data'
import data from './examples/data.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		"A menubar holds an application's menus in one bar, as a desktop app's File, Edit and View. Put Glaze [Menus](/docs/menu) inside: their triggers take the bar's look, and every row, submenu and check works as in a single menu. Name it with `aria-label`.",
	sections: [
		{
			title: 'Basic',
			text: 'The bar is one tab stop. Left and Right move between the triggers and between open menus, and while one menu is open, pointing at another trigger switches to it.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` stacks the triggers; Up and Down move between them and the menus open beside the bar.',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'From data',
			text: 'Each menu can take its rows as `items`; their shortcuts work while the menus are closed.',
			example: { Component: Data, code: data },
		},
	],
	design: `- Fluid Functionalism has no menubar; Glaze's is a quiet row of ghost triggers in muted text, with the hover fill under the pointer.
- The open menu's trigger takes the menu row's soft brand highlight, so the trigger and its popup read as one.
- The keyboard ring is an inset shadow on the focused trigger.
- The popups and their rows are [Menu](/docs/menu)'s.`,
	api: [
		{
			name: 'Menubar',
			sdk: 'menubar',
			description: '`children` are Glaze `Menu`s.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins the bar's triggers to one size step; omitted, they follow the size theme.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the bar, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
