import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Field from './examples/field'
import field from './examples/field.tsx?code'
import Groups from './examples/groups'
import groups from './examples/groups.tsx?code'
import Horizontal from './examples/horizontal'
import horizontal from './examples/horizontal.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import Scrollable from './examples/scrollable'
import scrollable from './examples/scrollable.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro:
		'Use a Listbox when the choices should stay in view: it works like a native select with several visible rows, with one tab stop, keyboard navigation and typeahead. Name it with `aria-label` or a `Field` label.',
	sections: [
		{
			title: 'Basic',
			text: '`value` and `onValueChange` hold the choice. In a single list, the selection follows the arrow keys, Home, End, Page Up, Page Down and typing; a disabled row is skipped.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Multiple',
			text: 'With `multiple`, the value is an array. A press or Space toggles a row, Shift selects a range from the last chosen row, and arrow keys move focus without changing the selection (`activation="automatic"` makes them select, like a file list). Neighbouring chosen rows read as one block.',
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Groups',
			text: "Groups and separators come from `items` (`{ type: 'group' }`, `{ type: 'separator' }`), or compose `ListboxGroup`, `ListboxGroupLabel` and `ListboxSeparator`.",
			example: { Component: Groups, code: groups },
		},
		{
			title: 'Icons',
			text: 'Compose `ListboxItem`s to give rows an `icon`.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Scrollable',
			text: '`maxHeight` caps the list; past it the list scrolls, starting at the chosen row, and the focused row stays clear of the edges.',
			example: { Component: Scrollable, code: scrollable },
		},
		{
			title: 'Horizontal',
			text: '`orientation="horizontal"` lays the rows out in a line; Left and Right move.',
			example: { Component: Horizontal, code: horizontal },
		},
		{
			title: 'Disabled and read-only',
			text: '`disabled` dims the list and takes it out of the tab order. `readOnly` keeps it focusable and readable but never changes the value.',
			example: { Component: States, code: states },
		},
		{
			title: 'In a field',
			text: "Inside a `Field`, the field's label names the list, its description describes it, and the list takes the field's `name` for forms.",
			example: { Component: Field, code: field },
		},
	],
	design: `- The rows are the Select's: muted text that lights when focused or chosen, a soft highlight that glides between rows, the stronger fill on chosen rows and a tick that draws in.
- The list sits in a hairline box (a 1px inset border, the menu radius) with 4px padding and 2px between rows (4px side by side).
- Options take real focus, so the keyboard ring is the focused row's \`:focus-visible\`: a pointer focuses rows too but draws no ring.
- Neighbouring chosen rows square off the corners they share, so a run of picks reads as one block.
- A disabled list is drawn at half opacity.`,
	api: [
		{
			name: 'Listbox',
			sdk: 'listbox',
			props: [
				{
					name: 'items',
					type: 'ListData<T>',
					description:
						'The rows, groups and separators. With no `children`, they render as Glaze rows.',
				},
				{
					name: 'maxHeight',
					type: 'number',
					description: 'A maximum height in pixels: past it, the list scrolls.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the list to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the list, composed after Glaze's.",
				},
			],
		},
		{
			name: 'ListboxItem',
			sdk: 'listbox',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph before the label.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the row, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: Glaze lays out the icon, label and tick; `label` is the row's text and what typing finds.",
				},
			],
		},
	],
}

export default page
