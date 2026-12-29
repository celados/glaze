import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Composed from './examples/composed'
import composed from './examples/composed.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Details from './examples/details'
import details from './examples/details.tsx?code'
import Dialog from './examples/dialog'
import dialog from './examples/dialog.tsx?code'
import Filters from './examples/filters'
import filters from './examples/filters.tsx?code'
import Footer from './examples/footer'
import footer from './examples/footer.tsx?code'
import Long from './examples/long'
import long from './examples/long.tsx?code'
import Suggestions from './examples/suggestions'
import suggestions from './examples/suggestions.tsx?code'
import Tabs from './examples/tabs'
import tabs from './examples/tabs.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		'Command is a search field over a list of actions that stays open. Focus stays in the field the whole time; the arrows move the highlight, Enter runs the highlighted command. Glaze ships the panel itself: a palette that opens on ⌘K is a composition of a [Dialog](/docs/dialog) around it.',
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: 'Type to filter, press ↓ ↑ to move, Enter to run. Rows come from `items`; a `{ type: "group" }` entry lists its rows under a heading. `CommandList` renders the ranked rows, here with an icon each. `onAction` receives the command that ran.',
			example: { Component: Basic, code: basic, stage: { minHeight: 400 } },
		},
		{
			title: 'Descriptions, shortcuts, disabled rows',
			text: "3 more fields per row: `description`, muted after the label; `shortcut`, which runs the command and shows as keycaps at the row's end; and `disabled`, which the arrows skip. Type `url`: `keywords` match too, and so does the description.",
			example: { Component: Details, code: details, stage: { minHeight: 400 } },
		},
		{
			title: 'Suggestions',
			text: '3 suggested rows lead until you type 1 letter, then the groups take over. `emptyItems` is the list while the search is empty.',
			example: {
				Component: Suggestions,
				code: suggestions,
				stage: { minHeight: 400 },
			},
		},
		{
			title: 'Tabs',
			text: 'Click a tab or press ← → in the field, then derive `items` from the value. Filters go in a `CommandFilters` row under the tabs.',
			example: { Component: Tabs, code: tabs, stage: { minHeight: 400 } },
		},
		{
			title: 'Filters',
			text: '`CommandFilters` is a frameless compact row under the field: drop borderless Selects or ghost Buttons in.',
			example: { Component: Filters, code: filters, stage: { minHeight: 400 } },
		},
		{
			title: 'Dialog and trigger shortcut',
			text: 'Press ⌘P (Ctrl+P) anywhere on this page: this demo binds its own combo around a [Dialog](/docs/dialog). A pick or Escape closes it. The dialog is the surface: `commandStyleList()` from `@celados/glaze/stylex/command` gives its three styles, `dialog` and `dialogBody` on the `DialogContent` (`styles`, `contentStyles`) and `dialogRoot` on the `Command`, which drops its own panel.',
			example: { Component: Dialog, code: dialog },
		},
		{
			title: 'Footer hints',
			text: '`CommandFooter` follows the menu: Select ↑ ↓, Tabs ← → while tabs are mounted, and ↵ named after the highlighted row (its `action`, or its label). Pass `hints` for your own.',
			example: { Component: Footer, code: footer, stage: { minHeight: 400 } },
		},
		{
			title: 'Custom rows',
			text: "Compose `CommandGroup`s and `CommandItem`s inside `CommandList` instead of passing `items`, one row per command. A row takes data, not children: its `icon`, label, `description` (here the group) and keycaps are Glaze's design, and `destructive` reads it in the danger colour. When `onAction` returns a promise, the row dims until it settles.",
			example: {
				Component: Composed,
				code: composed,
				stage: { minHeight: 400 },
			},
		},
		{
			title: 'Long lists',
			text: 'The list stops at 300px and scrolls under the field, keeping the highlighted row in view.',
			example: { Component: Long, code: long },
		},
		{
			title: 'Controlled',
			text: '`query` and `onQueryChange` hold the search, `value` and `onValueChange` the highlighted command. A controller from `createCommandController()` runs the highlighted command, pushes and pops pages from outside.',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- The field keeps DOM focus the whole time and points at the highlighted row through \`aria-activedescendant\`; a click on a row never blurs it.
- The highlight is the fluid hover fill and nothing else, one surface sliding between rows, with no focus ring in the list. The pointer and the keyboard move the same highlight.
- The first command is highlighted, and as the query changes the best match is, so Enter always has a target.
- The default filter is fuzzy: \`nf\` finds New file. Data commands are ranked by score; composed rows keep their order. The matched letters read in the foreground weight.
- Shortcuts are written \`mod+shift+p\`: ⌘ on Apple platforms, Ctrl elsewhere.
- A command that opens a page ends with a chevron; a running command dims to 60% with a progress cursor; a destructive one reads in the danger colour at 80% until highlighted.`,
	api: [
		{
			name: 'Command',
			sdk: 'command',
			description:
				"Its children are the panel's parts: a `CommandInput`, a `CommandEmpty` and a `CommandList`. `items` render as Glaze rows when the list has no children.",
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the panel to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CommandInput',
			sdk: 'command',
			description: 'Name it with `aria-label`.',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					default: 'search glass',
					description: 'The glyph before the field.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the input, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CommandList',
			sdk: 'command',
			description:
				"Its children are the rows; omitted, the command's visible `items` render as Glaze rows. A data item may carry `destructive: true`.",
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the list, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CommandItem',
			sdk: 'command',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph before the label.',
				},
				{
					name: 'description',
					type: 'string',
					description:
						'A muted line after the label, at its size. The search matches it too; a data command takes it as a field.',
				},
				{
					name: 'action',
					type: 'string',
					default: 'the label',
					description:
						'What a `CommandFooter` names Enter while the row is highlighted (`Go to Inbox`).',
				},
				{
					name: 'opensPage',
					type: 'boolean',
					default: 'false',
					description:
						'Ends the row with a chevron: choosing it opens a page of more commands. A composed command with `page` shows it already.',
				},
				{
					name: 'destructive',
					type: 'boolean',
					default: 'false',
					description:
						'An action that destroys something: the label and glyph read in the danger colour.',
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
						'Withheld: Glaze designs the row (icon, label with its match marks, description, keycaps, chevron). Free-form rows use the primitive.',
				},
			],
		},
		{
			name: 'CommandEmpty',
			sdk: 'command',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CommandTabs',
			description:
				"Tabs under the field that narrow the list: Glaze's compact Tabs. ← → in the field switch them (wrapping); a click keeps typing in the field. The row's `<div>` attributes pass through.",
			props: [
				{
					name: 'tabs',
					type: '{ value: string; label: string; icon?: IconComponent }[]',
					description: 'The tabs, in order.',
				},
				{
					name: 'value',
					type: 'string',
					description:
						"The selected tab's value: your state; derive `items` from it.",
				},
				{
					name: 'onValueChange',
					type: '(value: string) => void',
					description:
						'Called with the next tab on a click or ← → in the field.',
				},
				{
					name: 'aria-label',
					type: 'string',
					default: "'Filter results'",
					description: 'Names the tab row.',
				},
			],
		},
		{
			name: 'CommandFilters',
			description:
				"A frameless bar of controls under the field or under a `CommandTabs` row. Its children render compact. The bar's `<div>` attributes pass through.",
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the bar, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CommandFooter',
			description:
				"The hint strip under the list. The strip's `<div>` attributes pass through.",
			props: [
				{
					name: 'hints',
					type: '{ label: string; keys: string | string[] }[]',
					default: 'Select ↑↓, Tabs ←→',
					description:
						'Replaces the default hints and the Enter hint. `keys` is a combo (`mod+k`) or separate caps (`["up", "down"]`).',
				},
			],
		},
	],
}

export default page
