import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import Single from './examples/single'
import single from './examples/single.tsx?code'

const page: DocPageData = {
	intro: `A button that stays pressed, in the ghost [Button](/docs/button) look: muted at
rest, a selected tint under accent text while pressed. \`ToggleGroup\` holds
toggles that share one value, with one tab stop and the arrow keys between
them.`,
	sections: [
		{
			title: 'Basic',
			text: 'A `label`, an `icon`, or both. The label stays the same pressed or not; screen readers announce the state. A glyph-only toggle is square: name it with `aria-label`.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Controlled',
			text: '`pressed` and `onPressedChange` hold the state.',
			example: { Component: Controlled, code: controlled },
		},
		{
			title: 'Group',
			text: "In a `ToggleGroup` each toggle takes a `value` and the group's `value` is an array. One is pressed at a time; `deselectable={false}` keeps one pressed once any is. `mirror` flips a glyph that points a way in right-to-left text.",
			example: { Component: Single, code: single },
		},
		{
			title: 'Multiple',
			text: '`multiple` lets several toggles stay pressed at once.',
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Disabled',
			text: 'A disabled toggle leaves the tab order; `focusableWhenDisabled` keeps it reachable with `aria-disabled`, so a hint can say why.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Color',
			text: "The pressed text follows the region's brand; `color` picks a status, `gray` or an imported brand bundle.",
			example: { Component: Color, code: color },
		},
	],
	design: `- A toggle is Button's \`ghost\` variant: the same box, press effect (the surface shrinks 1px per side) and focus ring.
- Pressed is the neutral selected tint under accent text (the ink when no brand is set). Hover and press paint only an unpressed toggle, so the states never overlap.
- Glyphs thicken on hover as a button's do (stroke width 1.5 → 2 over 80ms).`,
	api: [
		{
			name: 'Toggle',
			sdk: 'toggle',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'The visible label; it names the toggle. Omit it for a glyph-only toggle named by `aria-label`.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph, out of the accessible name.',
				},
				{
					name: 'mirror',
					type: 'boolean',
					default: 'false',
					description:
						'Flips the glyph right to left, for one that points a way.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins one size step; omitted, it follows the size theme.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The accent of the pressed tint and text. Omitted, the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the pressed text.',
				},
				{
					name: 'children',
					type: '—',
					description: "Withheld: the toggle's structure is Glaze's.",
				},
			],
		},
		{
			name: 'ToggleGroup',
			sdk: 'toggle',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins every toggle inside to one size step.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description: 'The accent of every toggle inside.',
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the pressed text.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the group, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
