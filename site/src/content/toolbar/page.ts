import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Field from './examples/field'
import field from './examples/field.tsx?code'
import Ghost from './examples/ghost'
import ghost from './examples/ghost.tsx?code'
import Surface from './examples/surface'
import surface from './examples/surface.tsx?code'
import Text from './examples/text'
import text from './examples/text.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro: `One tab stop for the whole row: Tab enters on the item focused last, the arrow
keys move between items and wrap, Home and End go to the ends. Buttons take a
\`label\`, an \`icon\`, or both; a glyph-only button is named by its \`tooltip\`, which
also shows its \`shortcut\`.
Glaze's [Toggle](/docs/toggle) and ToggleGroup join as they are. Name the toolbar
with \`aria-label\`.`,
	sections: [
		{
			title: 'Basic',
			text: "A glyph button's `tooltip` names it and shows its `shortcut` caps. A ToggleGroup inside is no tab stop of its own: the arrows walk into it. With `multiple` each toggle presses on its own; without it one stays pressed, and `deselectable={false}` keeps it from emptying.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Text buttons and menus',
			text: "`shortcut` on a labelled button draws its caps at the button's end. A menu trigger joins through `ToolbarButton`'s `render`, which hands it the button's props and content. Down opens the menu.",
			example: { Component: Text, code: text },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` makes a column where Up and Down move; give the ToggleGroup inside the same orientation. The hairline runs across.',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'Ghost',
			text: '`variant="ghost"` drops the hairline frame, for a toolbar that sits inside another surface. A standalone `Toggle` joins like a button and presses on its own.',
			example: { Component: Ghost, code: ghost },
		},
		{
			title: 'Disabled items',
			text: 'A disabled item stays reachable, dimmed, so the arrows do not jump over it; `focusableWhenDisabled={false}` skips it. `disabled` on a group or on the toolbar disables everything inside.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Surface',
			text: '`surface` raises the bar on the card surface, for a toolbar that floats over content.',
			example: { Component: Surface, code: surface },
		},
		{
			title: 'Fields',
			text: "`ToolbarInput` is a text field at the buttons' height. It keeps Home, End and the arrows for its caret until the caret reaches an end.",
			example: { Component: Field, code: field },
		},
	],
	design: `- One tab stop for the whole toolbar: the item focused last, else the first enabled one. Left and Right (Up and Down when vertical) move focus, Home and End jump to the ends, and keys typed into a field inside stay the field's.
- \`variant="outline"\` (the default) frames the items 4px in with a hairline, its corners the items' plus 5px, so a capsule stays a capsule; \`ghost\` draws no frame.
- The items are Button's \`ghost\` variant: muted at rest, the 1px press collapse. A glyph-only item is square. One hover fill glides between the items; a pressed toggle is never lit and reads in the foreground.
- Items sit 2px apart; the hairline between sets is 20px long (16px compact), keeps 4px from its neighbors and turns with the orientation.
- A single-choice ToggleGroup never empties with \`deselectable={false}\`; a multiple one presses each toggle on its own (\`aria-pressed\`).
- \`surface\` puts the bar on the card color with a level-2 shadow, the shape's container corner and 4px of padding; in forced colors it gets a 1px border instead.
- A field is as tall as the buttons and 160px wide; disabled, it dims to 50% and stays focusable.`,
	api: [
		{
			name: 'Toolbar',
			sdk: 'toolbar',
			props: [
				{
					name: 'variant',
					type: "'outline' | 'ghost'",
					default: "'outline'",
					description:
						'`outline` frames the items with a hairline; `ghost` draws nothing, for a toolbar inside another surface.',
				},
				{
					name: 'surface',
					type: 'boolean',
					default: 'false',
					description:
						"Raises the toolbar on the card surface (shadow, corner, padding) instead of the variant's frame.",
				},
				{
					name: 'tooltipSide',
					type: "'top' | 'right' | 'bottom' | 'left'",
					default: "'top'",
					description:
						'The side every item\'s tooltip opens on; `right` suits `orientation="vertical"`.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins every item to one size step; omitted, the size theme applies.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
		{
			name: 'ToolbarButton',
			sdk: 'toolbar',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'The visible label; it names the item. Omit it for a glyph-only button named by its `tooltip` or `aria-label`.',
				},
				{
					name: 'tooltip',
					type: 'string',
					description:
						"A tooltip on the button. On a glyph-only button it is also the button's name; on a labelled one it describes.",
				},
				{
					name: 'shortcut',
					type: 'string',
					description:
						'A keystroke in UI SDK\'s syntax (`"mod+b"`), shown only (bind it with `useShortcut`): caps in the tooltip of a glyph-only button, at the end of a labelled one.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph, out of the accessible name.',
				},
				{
					name: 'trailingIcon',
					type: 'IconComponent',
					description:
						"A glyph after the label, such as a menu trigger's chevron. Ignored without a `label`.",
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze draws the glyph and label. A trigger joins through `render`.',
				},
			],
		},
		{
			name: 'ToolbarLink',
			sdk: 'toolbar',
			props: [
				{
					name: 'label',
					type: 'string',
					description: 'The visible label.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph.',
				},
				{
					name: 'children',
					type: '—',
					description: "Withheld: the link looks like the toolbar's buttons.",
				},
			],
		},
		{
			name: 'ToolbarSeparator',
			sdk: 'toolbar',
			props: [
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
