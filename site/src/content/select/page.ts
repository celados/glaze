import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import ErrorState from './examples/error-state'
import errorState from './examples/error-state.tsx?code'
import Field from './examples/field'
import field from './examples/field.tsx?code'
import Groups from './examples/groups'
import groups from './examples/groups.tsx?code'
import IconOnly from './examples/icon-only'
import iconOnly from './examples/icon-only.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import Scrollable from './examples/scrollable'
import scrollable from './examples/scrollable.tsx?code'
import Search from './examples/search'
import search from './examples/search.tsx?code'
import Variants from './examples/variants'
import variants from './examples/variants.tsx?code'

const page: DocPageData = {
	intro:
		'Give `Select` its rows as `items`: the trigger shows the chosen label before the list has ever opened, in server HTML too, and `SelectContent` with no children renders them as Glaze rows. Compose `SelectItem`s when rows carry icons.',
	sections: [
		{
			title: 'Basic',
			text: '`value` and `onValueChange` hold the choice; the value is `null` until something is picked. While closed, typing on the focused trigger selects the next match, like a native select.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Variants',
			text: '`bordered` (the default) for forms, `borderless` for a toolbar or a filter bar.',
			example: { Component: Variants, code: variants },
		},
		{
			title: 'With Icons',
			text: "A row takes an `icon`, and the trigger shows the chosen row's icon. Give the trigger its own `icon` for a fixed glyph instead.",
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Groups',
			text: "`SelectGroup` with a `SelectGroupLabel`, split by a `SelectSeparator`. In `items`, the same shape is `{ type: 'group' }` and `{ type: 'separator' }`.",
			example: { Component: Groups, code: groups },
		},
		{
			title: 'Scrollable List',
			text: 'The list is at most 300px tall (less when the viewport has less room) and scrolls with a fade at its edges; the keyboard keeps its row in view.',
			example: { Component: Scrollable, code: scrollable },
		},
		{
			title: 'Error State',
			text: '`error` on the trigger turns its border to the danger color, marks it `aria-invalid` and describes it with the message.',
			example: { Component: ErrorState, code: errorState },
		},
		{
			title: 'Disabled',
			text: '`disabled` on `Select` disables the whole control; `disabled` on a row skips it.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Multiple',
			text: 'With `multiple`, the value is an array, rows toggle and the list stays open between picks.',
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Search',
			text: "`search` on `SelectContent` puts a field at the top of the list (UI SDK's `SelectInput`): typing filters the rows by their label, arrows move through what is left while focus stays in the field, groups left empty hide and `emptyText` shows when nothing matches. Closing the list clears it.",
			example: {
				Component: Search,
				code: search,
				stage: { minHeight: 160 },
			},
		},
		{
			title: 'In a field',
			text: "Inside a `Field`, the field's label names the trigger, its description and errors describe it, and the select takes the field's `name` and `disabled`.",
			example: { Component: Field, code: field },
		},
		{
			title: 'Icon-only trigger',
			text: '`iconOnly` makes a square, glyph-only trigger for narrow layouts. Name it with `aria-label`; the chosen label stays in the trigger as visually hidden text.',
			example: { Component: IconOnly, code: iconOnly },
		},
	],
	design: `- Rows are muted and light to the foreground color when highlighted or chosen. The highlight is one soft surface that glides between rows under the pointer or the keyboard; the chosen row keeps a stronger fill.
- The tick draws in on the chosen row (80ms ease-out) and draws out faster (40ms ease-in). Its slot is always there, so a tick appearing never changes the row's width.
- The keyboard focus ring shows only while the keyboard drives the list; a pointer never draws it.
- The trigger follows the shape theme. The list caps it at rounded: under pill it keeps the rounded menu radii, under sharp it stays sharp.
- The list is at least as wide as the trigger, at most \`min(300px, available height)\` tall, sits 6px from the trigger and scrolls in Glaze's scroll area with a 32px scroll fade.
- The list enters on the moderate spring and leaves on its tween, from the side it opens on. Hover colors change over 80ms.
- The trigger keeps its pressed fill while the list is open.
- \`presentation="sheet"\` (or \`"auto"\` on small touch screens) opens the rows in a bottom sheet with finger-height rows.`,
	api: [
		{
			name: 'Select',
			sdk: 'select',
			props: [
				{
					name: 'items',
					type: 'ListData<T>',
					description:
						'The rows: values, labels, groups and separators. With them the trigger shows the chosen label before the list first opens and in server HTML, and `SelectContent` with no children renders them.',
				},
				{
					name: 'placeholder',
					type: 'string',
					default: "'Select…'",
					description: 'Shown, muted, while nothing is chosen.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the trigger and the list to one density step; omitted, both follow the size theme.',
				},
			],
		},
		{
			name: 'SelectTrigger',
			sdk: 'select',
			props: [
				{
					name: 'variant',
					type: "'bordered' | 'borderless'",
					default: "'bordered'",
					description: 'Borderless for a toolbar or a filter bar.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						"A fixed glyph before the value. Omitted, the trigger shows the chosen row's `icon`.",
				},
				{
					name: 'iconOnly',
					type: 'boolean',
					default: 'false',
					description:
						'A square trigger showing `icon` alone, without the value or the chevron. Name it with `aria-label`.',
				},
				{
					name: 'error',
					type: 'string',
					description:
						'An error message under the trigger: danger border, `aria-invalid`, described by the message. In a `Field`, use its `invalid` and `FieldError`.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Size for the trigger alone; prefer `size` on `Select` so the list matches.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the trigger, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze lays out the icon, value and chevron.',
				},
			],
		},
		{
			name: 'SelectContent',
			sdk: 'select',
			props: [
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The rows. Omitted, the select's `items` render as Glaze rows.",
				},
				{
					name: 'sideOffset',
					type: 'number',
					default: '6',
					description: 'Gap between the trigger and the list.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins the list to one density step; omitted, it follows `Select`'s `size`.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Styles for the list's frame, composed after Glaze's.",
				},
				{
					name: 'search',
					type: 'boolean',
					default: 'false',
					description:
						'A search field at the top of the list that filters the rows; closing clears it.',
				},
				{
					name: 'searchLabel / searchPlaceholder',
					type: 'string / string',
					default: "'Search' / 'Search…'",
					description: "The search field's name and placeholder.",
				},
				{
					name: 'emptyText',
					type: 'string',
					default: "'No results.'",
					description: 'The line shown while the search matches nothing.',
				},
			],
		},
		{
			name: 'SelectItem',
			sdk: 'select',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						"A glyph before the label; the trigger shows the chosen row's glyph.",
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
						"Withheld: Glaze lays out the icon, label and tick; `label` is the text (omitted, the label from `items`). Free-form rows use UI SDK's `SelectItem` directly.",
				},
			],
		},
	],
}

export default page
