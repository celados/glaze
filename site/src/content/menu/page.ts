import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Context from './examples/context'
import context from './examples/context.tsx?code'
import Controller from './examples/controller'
import controller from './examples/controller.tsx?code'
import Data from './examples/data'
import data from './examples/data.tsx?code'
import Groups from './examples/groups'
import groups from './examples/groups.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import Searchable from './examples/searchable'
import SearchableMultiple from './examples/searchable-multiple'
import searchableMultiple from './examples/searchable-multiple.tsx?code'
import searchable from './examples/searchable.tsx?code'
import Submenus from './examples/submenus'
import submenus from './examples/submenus.tsx?code'
import Triggered from './examples/triggered'
import triggered from './examples/triggered.tsx?code'
import { playground } from './playground'

const page: DocPageData = {
	intro:
		"A menu is a list of actions and options that opens from a button, or at the pointer on a right-click. `Menu` holds the state, `MenuTrigger` opens it and `MenuContent` is the popup with its rows. The trigger is the app's own button, passed through `render`. Arrows move through the rows, typing jumps to a matching one, Enter runs it and Escape closes the menu.",
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: "2 forms: an inline panel, or a popup on any trigger. Glaze's `Menu` is always the popup; the inline panel of picks is a [Listbox](/docs/listbox), with the same rows, icons and fluid highlight. `deselectable` lets a second click clear the pick.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Groups',
			text: 'A group with a label names a set of rows; a separator divides them. In a `Menu`, the same parts are `MenuGroup`, `MenuGroupLabel` and `MenuSeparator`.',
			example: { Component: Groups, code: groups },
		},
		{
			title: 'Triggered menu',
			text: '3 parts: `Menu`, `MenuTrigger`, `MenuContent`. Any element goes in `render`. A `MenuRadioGroup` keeps one row picked; `onAction` on the root receives the `value` of any row that ran.',
			example: { Component: Triggered, code: triggered },
		},
		{
			title: 'Submenus',
			text: 'Hover Move to, then cut across Share to its submenu: the highlight stays on Move to until you stop on another row.',
			example: { Component: Submenus, code: submenus },
		},
		{
			title: 'Multiple selection',
			text: "`MenuCheckboxItem` rows become checkboxes and the menu stays open; the check draws in at the row's end.",
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Searchable menu',
			text: "A menu takes no text field: the pointer moves focus from row to row, and a field needs its keys (UI SDK's Menu sends a search box to a popover). A list of picks with a search is a [Select](/docs/select) with `search` on its content: type to filter, arrow down to a row, press Enter. Groups left empty hide, and closing clears the search.",
			example: {
				Component: Searchable,
				code: searchable,
				stage: { minHeight: 160 },
			},
		},
		{
			title: 'Searchable multiple selection',
			text: 'Both at once: `multiple` with `search`. Enter toggles the highlighted row and the list stays open on the search. Creating a value from the query is a [Combobox](/docs/combobox) (Create from the query).',
			example: {
				Component: SearchableMultiple,
				code: searchableMultiple,
				stage: { minHeight: 160 },
			},
		},
		{
			title: 'Context menu',
			text: "Fluid Functionalism's context menu is this menu opened at the pointer: put a `MenuContextTrigger` in place of the trigger. A right-click or a long press opens it where it happened; once the area is a tab stop (`tabindex={0}`), Shift+F10 or the context-menu key opens it from the keyboard. Escape closes it and returns focus. The area's look and content are the app's.",
			example: { Component: Context, code: context },
		},
		{
			title: 'From data',
			text: '`items` describes the rows as data (actions, separators, checkboxes, radio groups, submenus); a `MenuContent` with no children renders them, and their shortcuts work.',
			example: { Component: Data, code: data },
		},
		{
			title: 'One menu for many triggers',
			text: 'A controller from `createMenuController()` connects triggers outside the menu. Each passes its row as the `payload`, which the actions read, so a list renders one menu instead of one per row.',
			example: { Component: Controller, code: controller },
		},
	],
	design: `- While the menu is open, a trigger styled with Glaze's button keeps its pressed look.
- The popup unfolds from the side it opens on: a fade, a 4px slide away from its anchor and \`scaleY\` 0.96 → 1 on the \`moderate\` spring, leaving on the matching exit tween. A popup that flips above its anchor grows upward. Reduced motion keeps the fade.
- The popup sits 6px off its trigger, is at least 160px and its trigger's width, at most 320px wide, and as tall as the room available, then scrolls.
- The highlight is one soft surface sliding between rows under the pointer or the keyboard; while the keyboard drives the list, the highlighted row also draws a ring. A destructive row takes the danger ink and tint.
- A submenu's open trigger stays lit while the pointer is in the submenu, so the pointer can cut across other rows on its way there.
- A checkbox or radio row's check sits in a fixed slot at the row's end, so checking never shifts the label; it draws in over 80ms and out over 40ms.`,
	api: [
		{
			name: 'Menu',
			sdk: 'menu',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the popup and its submenus to one size step; omitted, they follow the size theme.',
				},
			],
		},
		{
			name: 'MenuContent',
			sdk: 'menu',
			description:
				"`children` are the rows; omitted, the menu's `items` render as Glaze rows. `MenuSubContent` takes the same props.",
			props: [
				{
					name: 'sideOffset',
					type: 'number',
					default: '6',
					description:
						"UI SDK's prop, re-defaulted: the popup's gap from its trigger.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins the popup to one size step; omitted, it follows Menu's `size`.",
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
			name: 'MenuItem',
			sdk: 'menu',
			description:
				'`MenuCheckboxItem`, `MenuRadioItem` and `MenuSubTrigger` take the same data props. A link row renders an `<a href>` through `render`.',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph before the label, decorative.',
				},
				{
					name: 'description',
					type: 'string',
					description:
						'A second line under the label; it describes the row (`aria-describedby`) without joining its name.',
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
						"Withheld: Glaze designs the row (glyph, label, description, the shortcut's keycaps). Free-form rows use the primitive.",
				},
			],
		},
	],
}

export default page
