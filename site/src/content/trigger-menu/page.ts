import type { DocPageData } from '../types'

import Commands from './examples/commands'
import commands from './examples/commands.tsx?code'
import Mentions from './examples/mentions'
import mentions from './examples/mentions.tsx?code'
import Rows from './examples/rows'
import rows from './examples/rows.tsx?code'
import Triggers from './examples/triggers'
import triggers from './examples/triggers.tsx?code'

const page: DocPageData = {
	intro:
		"A trigger menu suggests at the caret when a trigger character is typed in a text field: `@` for people, `/` for commands, `#` for channels. Focus stays in the field; the arrows move the highlight, Enter or Tab inserts the choice, and Escape closes the list. The field is a Glaze [Field](/docs/field) whose `FieldControl` renders the `TriggerMenuInput`, so it takes the field's box, label and errors.",
	sections: [
		{
			title: 'Mentions',
			text: '`triggers` lists each `char` with its `items`; the list narrows as you type after it. `onSelect` receives the chosen value. Keep a `TriggerMenuStatus` in the menu: it tells screen readers how many suggestions there are.',
			example: { Component: Mentions, code: mentions },
		},
		{
			title: 'Several triggers',
			text: "One field, several lists. `boundary: 'start'` makes `/` count only at the start of the text. `items` can be a loader: it receives the query and an abort signal, and the menu says it is loading meanwhile.",
			example: { Component: Triggers, code: triggers },
		},
		{
			title: 'Commands with arguments',
			text: 'A command item can take `arguments`. After it is inserted, `TriggerMenuHint` shows the arguments still to type as ghost text at the caret, and each argument can suggest values of its own.',
			example: { Component: Commands, code: commands },
		},
		{
			title: 'Custom rows',
			text: 'Compose `TriggerMenuItem`s in a `TriggerMenuList` instead of passing `items`: `icon`, a `description` line, groups with labels, separators and disabled rows. `keywords` match besides the label.',
			example: { Component: Rows, code: rows },
		},
	],
	design: `- The popup opens at the caret on [Menu](/docs/menu)'s surface: a level-3 shadow, at most 300px tall and the room available, its body scrolling in a [Scroll area](/docs/scroll-area). It unfolds and leaves with the anchored popup motion.
- Rows are muted until highlighted, then sit on the soft fill; focus never leaves the field. A disabled row can be highlighted but not chosen.
- A row's \`description\` is a second line in the caption size; it describes the row without joining its name or what is inserted.
- The argument hint is muted ghost text at the caret, hidden from screen readers.`,
	api: [
		{
			name: 'TriggerMenu',
			sdk: 'trigger-menu',
			description:
				"Renders no element of its own. Put a `TriggerMenuContent` inside for Glaze's popup.",
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins the popup and its rows to one size step.',
				},
			],
		},
		{
			name: 'TriggerMenuContent',
			sdk: 'trigger-menu',
			description:
				"`children` go inside Glaze's scroll area; omitted, a `TriggerMenuList` renders the current trigger's items.",
			props: [
				{
					name: 'sideOffset',
					type: 'number',
					default: '6',
					description:
						"UI SDK's prop, re-defaulted: the popup's gap from the caret.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins the popup to one size step; omitted, it follows TriggerMenu's.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the popup, composed after Glaze's.",
				},
			],
		},
		{
			name: 'TriggerMenuItem',
			sdk: 'trigger-menu',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph before the label, decorative.',
				},
				{
					name: 'mirror',
					type: 'boolean',
					default: 'false',
					description:
						'Flips the glyph right to left, for one that points a way.',
				},
				{
					name: 'description',
					type: 'string',
					description:
						'A second line under the label; it describes the row without joining its name or what is inserted.',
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
						'Withheld: Glaze designs the row (glyph, label, description). Free-form rows use the primitive.',
				},
			],
		},
		{
			name: 'TriggerMenuStatus',
			sdk: 'trigger-menu',
			description:
				'The polite status outside the popup, visually hidden. Without children it says the count and the keys once typing pauses.',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: 'StyleX overrides; give it styles to show it.',
				},
			],
		},
	],
}

export default page
