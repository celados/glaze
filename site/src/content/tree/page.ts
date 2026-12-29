import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Checkable from './examples/checkable'
import checkable from './examples/checkable.tsx?code'
import Controller from './examples/controller'
import controller from './examples/controller.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Links from './examples/links'
import links from './examples/links.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'

const page: DocPageData = {
	intro:
		'A tree shows a hierarchy of rows that expand and collapse: files, pages, an outline. It is one tab stop: Up and Down move between visible rows, Right opens a branch or steps into it, Left closes it or steps out, and typing jumps to a matching row. Name it with `aria-label`.',
	sections: [
		{
			title: 'Basic',
			text: 'The whole hierarchy as data in `items`; each item with `children` is a branch. `value` and `onValueChange` hold the chosen row, `defaultExpanded` the branches open at first. A disabled row stays focusable.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Composed items',
			text: 'Nest `TreeItem`s instead of passing `items`; an item with children is a branch. `icon` puts a glyph before the label.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Multiple selection',
			text: '`mode="multiple"` keeps a list of values: Shift extends the selection, and Ctrl or ⌘ with A selects every visible row.',
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Checkboxes',
			text: '`checkable` adds tri-state checkboxes, apart from the selection; Space checks the focused row. Checking a branch checks everything in it, and a branch shows mixed while only some of it is checked. `mode="none"` turns selection off.',
			example: { Component: Checkable, code: checkable },
		},
		{
			title: 'Links',
			text: 'Items with `href` render their labels as links; `current` marks the page you are on.',
			example: { Component: Links, code: links },
		},
		{
			title: 'Paths and the controller',
			text: '`paths` builds the hierarchy from file paths: folders become branches and sort before files, and a path ending in `/` is an empty folder. A controller from `createTreeController()` expands, collapses and moves focus from outside.',
			example: { Component: Controller, code: controller },
		},
	],
	design: `- Rows are a control high with the menu row's radius. Labels are muted until hovered, chosen or current, which turn them foreground; the chosen and current rows sit on the active fill.
- Each level steps in by one glyph and one gap, and a leaf keeps the chevron's slot, so labels line up across levels.
- A branch's chevron turns on the \`fast\` tween as it opens.
- A group opens on its measured height over the \`moderate\` duration and closes faster, on the \`fast\` one.
- The focused row draws the focus ring as an inset shadow on the row itself; hover answers a mouse only.`,
	api: [
		{
			name: 'Tree',
			sdk: 'tree',
			description:
				'`items` or `paths` render as Glaze rows when the tree has no children; `children` are `TreeItem`s.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the rows to one size step; omitted, they follow the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the tree, composed after Glaze's.",
				},
			],
		},
		{
			name: 'TreeItem',
			sdk: 'tree',
			description:
				"`children` are the item's own `TreeItem`s (or a function of its state returning them): with any, Glaze wraps them in a group and the item is a branch. With `checkable` on the tree, the row shows a checkbox.",
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph before the label (a folder, a file).',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the row, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
