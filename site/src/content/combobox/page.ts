import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Create from './examples/create'
import create from './examples/create.tsx?code'
import Groups from './examples/groups'
import groups from './examples/groups.tsx?code'
import HideSelected from './examples/hide-selected'
import hideSelected from './examples/hide-selected.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import LongList from './examples/long-list'
import longList from './examples/long-list.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'
import Variants from './examples/variants'
import variants from './examples/variants.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		'Items are data on the root: the input shows the chosen label before the list has ever opened, in server HTML too, and `ComboboxContent` with no children renders a row per match.',
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: 'Items are data on the root; `ComboboxContent` renders a row per match. Type, then press Enter to pick the highlighted row. `autoHighlight` highlights the first match while typing, so Enter always has a target. The part of a row that matches the query is marked.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With icons',
			text: '`icon` on the input puts a glyph before the text; `ComboboxItem`s carry their own. `clearable` adds a clear button while there is a value or text.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Multiple selection',
			text: '`multiple` puts a chip per pick in the box, which grows a line at a time. The list stays open as rows toggle. Press Backspace in an empty field to drop the last chip.',
			example: {
				Component: Multiple,
				code: multiple,
				stage: { minHeight: 160 },
			},
		},
		{
			title: 'Create from the query',
			text: '`ComboboxCreate`, after the rows, offers the query as a new option whenever it matches no label exactly. Type a component that is not there, then press Enter. If `onCreate` returns a Promise, the row dims until it settles.',
			example: { Component: Create, code: create, stage: { minHeight: 160 } },
		},
		{
			title: 'Hide picked rows',
			text: '`hideSelected` takes a pick out of the list, so it reads as what is left to add. Remove a chip to bring its row back.',
			example: {
				Component: HideSelected,
				code: hideSelected,
				stage: { minHeight: 160 },
			},
		},
		{
			title: 'Variants',
			example: { Component: Variants, code: variants },
		},
		{
			title: 'Groups',
			text: "Groups and separators come from `items` (`{ type: 'group' }`, `{ type: 'separator' }`). Filtering hides a group once none of its rows match.",
			example: { Component: Groups, code: groups },
		},
		{
			title: 'Long list',
			text: 'String items are their own value and label. The list scrolls past 300px.',
			example: {
				Component: LongList,
				code: longList,
				stage: { minHeight: 160 },
			},
		},
		{
			title: 'Error & disabled',
			text: '`error` on the input turns the box to the danger ring and describes the input with the message; `disabled` on the root locks it.',
			example: { Component: States, code: states },
		},
	],
	design: `- The list is the Select's: the same popup surface, rows, gliding highlight, tick and 300px cap with a scroll fade. It sits 6px under the box and matches its width.
- The part of a row that matches the query is drawn in the foreground color at weight 600; the rest of the row stays muted until it is lit.
- The chevron turns over while the list is open, on the fast tier.
- With \`multiple\`, chips wrap inside the box and the input takes what is left of the last line; the clear button and the chevron hold the first line's end, so chips wrap under them.
- \`borderless\` drops the resting ring: the hairline shows under the pointer and the focus ring while typing. Read-only and disabled chips keep their text and lose the remove button.
- While nothing matches, one muted line holds the popup's body, so the popup never collapses to nothing.
- The create row leads with a plus glyph and dims to 60% while its action runs.`,
	api: [
		{
			name: 'Combobox',
			sdk: 'combobox',
			props: [
				{
					name: 'items',
					type: 'ListData<T>',
					description:
						'The rows: values, labels, groups and separators. With them the input shows the chosen label before the list first opens and in server HTML, and `ComboboxContent` with no children renders the matches.',
				},
				{
					name: 'hideSelected',
					type: 'boolean',
					default: 'false',
					description:
						'With `multiple` and `items`: picked items leave the list, so it reads as what is left to add; the chips are the way back.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the input and the list to one density step; omitted, both follow the size theme.',
				},
			],
		},
		{
			name: 'ComboboxInput',
			sdk: 'combobox',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph before the text (a search glass).',
				},
				{
					name: 'clearable',
					type: 'boolean',
					default: 'false',
					description:
						'A clear button at the end while there is a value or text to clear.',
				},
				{
					name: 'clearLabel',
					type: 'string',
					default: "'Clear'",
					description: "The clear button's name.",
				},
				{
					name: 'triggerLabel',
					type: 'string',
					default: "'Show options'",
					description:
						'The name of the chevron that opens and closes the list. It stays out of the tab order.',
				},
				{
					name: 'removeLabel',
					type: '(label: string) => string',
					default: '`Remove ${label}`',
					description: "A chip's remove button name (`multiple`).",
				},
				{
					name: 'error',
					type: 'string',
					description:
						'An error message under the box: the danger ring, `aria-invalid`, described by the message. In a `Field`, use its `invalid` and `FieldError`.',
				},
				{
					name: 'variant',
					type: "'bordered' | 'borderless'",
					default: "'bordered'",
					description: 'Framed at rest, or invisible until hovered or focused.',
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
			name: 'ComboboxContent',
			sdk: 'combobox',
			props: [
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The rows: `ComboboxItem`s and a `ComboboxCreate`. Omitted, the combobox's visible `items` render as Glaze rows.",
				},
				{
					name: 'emptyText',
					type: 'string',
					default: "'No results.'",
					description: 'The line shown while nothing matches.',
				},
				{
					name: 'allSelectedText',
					type: 'string',
					default: "'Everything is selected.'",
					description:
						'Shown instead once `hideSelected` has made every item a chip and nothing is typed.',
				},
				{
					name: 'sideOffset',
					type: 'number',
					default: '6',
					description: 'Gap between the box and the list.',
				},
				{
					name: 'anchor',
					type: 'Element',
					default: 'the box',
					description: 'The list lines up with the box and matches its width.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins the list to one density step; omitted, it follows `Combobox`'s `size`.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Styles for the popup, composed after Glaze's.",
				},
			],
		},
		{
			name: 'ComboboxItem',
			sdk: 'combobox',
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
						'Withheld: Glaze lays out the icon, the label with its match marks, and the tick; `label` is the text.',
				},
			],
		},
		{
			name: 'ComboboxCreate',
			sdk: 'combobox',
			props: [
				{
					name: 'label',
					type: '(query: string) => string',
					default: '`Create “${query}”`',
					description: "The row's text from the query.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the row, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze draws a plus glyph and the label.',
				},
			],
		},
	],
}

export default page
