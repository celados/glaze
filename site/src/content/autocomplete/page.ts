import type { DocPageData } from '../types'

import Async from './examples/async'
import asyncSearch from './examples/async.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Custom from './examples/custom'
import custom from './examples/custom.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Inline from './examples/inline'
import inline from './examples/inline.tsx?code'
import Limit from './examples/limit'
import limit from './examples/limit.tsx?code'
import Search from './examples/search'
import search from './examples/search.tsx?code'

// FF's frames rest open (the list and the completion on show until the
// pointer enters); Glaze's rest closed, as an app's field does.
const stage = { minHeight: 320, align: 'top' } as const

const page: DocPageData = {
	intro:
		'Anything typed is valid: the value is the text, and a form submits the text. Use it for a search box, an address or a free-form field; use [Combobox](/docs/combobox) when the value must be one of the options.',
	sections: [
		{
			title: 'Basic',
			text: 'The value is what you type; a suggestion only fills the field. Arrow down into the list and press Enter, or click a row.',
			example: { Component: Basic, code: basic, stage },
		},
		{
			title: 'Inline completion',
			text: '`inlineComplete` fills in the rest of the first suggestion that starts with the typed text, with the added text selected. End or Right Arrow takes it; Backspace or Escape takes it back out. Arrowing onto a row fills in that row instead.',
			example: { Component: Inline, code: inline, stage },
		},
		{
			title: 'Async search',
			text: "Search on your side with UI SDK's `useAsyncOptions`, pass its `items` and `status` with `filter={false}`, and send the text to `setQuery`. It waits for typing to pause and drops stale answers.",
			example: { Component: Async, code: asyncSearch, stage },
		},
		{
			title: 'Limit',
			text: 'To keep the list short, filter on your side and pass only the first matches with `filter={false}`.',
			example: { Component: Limit, code: limit, stage },
		},
		{
			title: 'Custom rows',
			text: "Render your own row from UI SDK's parts with the Autocomplete style functions, and keep the match drawn heavier with `AutocompleteItemText`'s segments.",
			example: { Component: Custom, code: custom, stage },
		},
		{
			title: 'Disabled',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Search',
			text: 'A search glass (`icon`), a clear button (`clearable`) and groups of suggestions. Enter with no suggestion highlighted calls `onSubmit` with the text; `submitOnSelect` also searches as soon as a suggestion is chosen.',
			example: { Component: Search, code: search },
		},
		{
			title: 'Controlled, with a trigger',
			text: '`value` and `onValueChange` hold the text. `triggerLabel` adds a chevron, named by that text, that opens the whole list; without it, suggestions open as the user types. `error` draws the danger ring and describes the input.',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- Free text, not a pick: the value is what was typed, and a suggestion only fills the field. Nothing is highlighted until an arrow key asks, so Enter on a plain query keeps the typed text (and still submits a form).
- The field is the control frame every Glaze text field shares: the input radius, a 1px border and the focus ring.
- The list is the Select's: the same popup surface, rows, gliding highlight and 300px cap with a scroll fade, 6px under the box and as wide as it.
- The part of a suggestion that matches the text is drawn in the foreground color at weight 600; the rest stays muted until the row is lit.
- A suggestion row has no tick: choosing one only fills in the text.
- While nothing matches, one muted line holds the popup's body.`,
	api: [
		{
			name: 'Autocomplete',
			sdk: 'autocomplete',
			props: [
				{
					name: 'items',
					type: 'ListData<string>',
					description:
						'The suggestions, groups and separators. `AutocompleteContent` with no children renders the visible ones.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the field and the list to one density step; omitted, both follow the size theme.',
				},
			],
		},
		{
			name: 'AutocompleteInput',
			sdk: 'autocomplete',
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
					description: 'A clear button while there is text.',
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
					description:
						'A chevron that opens and closes the suggestions, named by this text. Omitted, there is none: suggestions open as the user types.',
				},
				{
					name: 'error',
					type: 'string',
					description:
						"An error message under the box: the danger ring, `aria-invalid` and the message as the input's description.",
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
			name: 'AutocompleteContent',
			sdk: 'autocomplete',
			props: [
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						'Composed `AutocompleteItem`s. Omitted, the visible `items` render as Glaze rows.',
				},
				{
					name: 'emptyText',
					type: 'string',
					default: "'No suggestions.'",
					description: 'The line shown while nothing matches.',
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
					description: 'Pins the list to one density step.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Styles for the popup, composed after Glaze's.",
				},
			],
		},
		{
			name: 'AutocompleteItem',
			sdk: 'autocomplete',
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
						'Withheld: Glaze lays out the icon and the text with its match marks.',
				},
			],
		},
	],
}

export default page
