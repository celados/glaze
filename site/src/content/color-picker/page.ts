import type { DocPageData } from '../types'

import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Oklch from './examples/oklch'
import oklch from './examples/oklch.tsx?code'
import Options from './examples/options'
import options from './examples/options.tsx?code'
import Panel from './examples/panel'
import panel from './examples/panel.tsx?code'
import Popover from './examples/popover'
import popover from './examples/popover.tsx?code'
import Removable from './examples/removable'
import removable from './examples/removable.tsx?code'
import SwatchRow from './examples/swatch-row'
import swatchRow from './examples/swatch-row.tsx?code'
import Swatches from './examples/swatches'
import swatches from './examples/swatches.tsx?code'

const page: DocPageData = {
	intro:
		'A color picker panel with HEX, RGB, HSL and OKLCH formats, an alpha channel, optional swatches and an eyedropper, as an inline panel (`ColorPicker`) or behind a trigger (`ColorPickerPopover`). The value is a CSS color string in the chosen format.',
	sections: [
		{
			title: 'Default',
			text: 'The square sets two channels (saturation and brightness), the rails set the hue and the alpha. The field reads any CSS color, named colors included, with the alpha percent beside it. Arrow keys nudge a thumb.',
			example: { Component: Panel, code: panel },
		},
		{
			title: 'Popover',
			text: "The `field` trigger is a bordered button with the label, the color's tile and its hex. On small touch screens the panel opens as a sheet from the bottom.",
			example: { Component: Popover, code: popover },
		},
		{
			title: 'With Swatches',
			text: '`swatches` takes any CSS colors and shows them in a strip under the fields; the one matching the color is selected.',
			example: { Component: Swatches, code: swatches },
		},
		{
			title: 'OKLCH Format',
			text: "`defaultFormat` picks the format the field and the value start in. Choosing another format in the menu writes the same color again in it, through `onValueChange`, so the app stays in sync without touching the color. `formats` sets the menu's choices.",
			example: { Component: Oklch, code: oklch },
		},
		{
			title: 'Controlled',
			text: '`value` and `onValueChange` hold the color; `onValueCommit` runs once an interaction that changed it ends (the pointer lifts, a key is pressed, a swatch is picked): the moment to save.',
			example: { Component: Controlled, code: controlled },
		},
		{
			title: 'Removable Trigger',
			text: '`onRemove` adds an X inside the `field` trigger: the trigger becomes one field of two segments, one hover gliding between them, and the X runs `onRemove` without opening the panel. The app drops the color; here "+ Add fill" brings it back.',
			example: { Component: Removable, code: removable },
		},
		{
			title: 'A swatch row with a custom color',
			text: 'Presets as `colorSwatch()` buttons, ending in `trigger="swatch"`: a tile the size of a preset that opens the full picker, ringed while the color is not a preset.',
			example: { Component: SwatchRow, code: swatchRow },
		},
		{
			title: 'Alpha and formats',
			text: '`alpha={false}` leaves out the alpha rail and percent (a pasted translucent color still keeps its alpha). One format, or none, hides the format menu.',
			example: { Component: Options, code: options },
		},
		{
			title: 'Eyedropper Support',
			text: "The eyedropper uses the browser's native `EyeDropper` API (Chromium-based browsers). It is hidden in browsers that do not support it; cancelling a pick changes nothing.",
		},
	],
	design: `- One compact card, 280px wide: the square, the hue rail, the alpha rail over an 8px checkerboard, a row with the format menu and the eyedropper, a row with the field and the alpha percent, then the swatch strip.
- The thumbs are 18px rounded squares filled with the live color, with a 2px white border and a soft shadow, so they stay visible on light and dark alike. A thumb never lags the pointer: it moves without a transition.
- Pressing the square or a rail grows its thumb to 115% on the fast spring; hovering the track lifts the thumb's shadow.
- Nothing clips: the square and the rails round their own backgrounds, so a thumb's focus ring shows whole at an edge.
- Swatches get FF's 40% gray hover ring; a white or clear tile keeps a hairline so it never vanishes into the surface.
- The field takes 16px text under a coarse pointer, so iOS never zooms in on focus.`,
	api: [
		{
			name: 'ColorPicker',
			sdk: 'color-picker',
			props: [
				{
					name: 'alpha',
					type: 'boolean',
					default: 'true',
					description:
						'The alpha rail and the alpha percent beside the field. `false` leaves both out.',
				},
				{
					name: 'formats',
					type: 'ColorFormat[]',
					default: "['hex', 'srgb', 'hsl', 'oklch']",
					description:
						'The formats the format menu offers, in order. One format or none hides the menu. Choosing one writes the color again in it.',
				},
				{
					name: 'defaultFormat',
					type: 'ColorFormat',
					description:
						"The format at first, when `format` is not controlled. Omitted, UI SDK's default for the space: hex in HSV.",
				},
				{
					name: 'onFormatChange',
					type: '(format: ColorFormat) => void',
					description:
						'Runs when the format menu picks a format; pair it with `format`.',
				},
				{
					name: 'swatches',
					type: 'string[]',
					description:
						'Preset colors (any CSS color) in a strip under the fields.',
				},
				{
					name: 'swatchesLabel',
					type: 'string',
					default: "'Presets'",
					description: "The presets' list name.",
				},
				{
					name: 'inputLabel',
					type: 'string',
					description:
						'The text field\'s name. Default the format\'s name: "Hex", "RGB", "HSL", "OKLCH".',
				},
				{
					name: 'alphaLabel',
					type: 'string',
					default: "'Alpha'",
					description: "The alpha percent field's name.",
				},
				{
					name: 'formatLabel',
					type: 'string',
					default: "'Format'",
					description: "The format menu's name, read before the format.",
				},
				{
					name: 'formatOpen / defaultFormatOpen / onFormatOpenChange',
					type: 'boolean / boolean / (open) => void',
					description: "The format menu's open state, controlled or not.",
				},
				{
					name: 'eyeDropperLabel',
					type: 'string',
					default: "'Pick from screen'",
					description:
						"The eyedropper's name. It shows only where the browser can pick from the screen.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the panel to one density step; omitted, the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the root (the card), composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: Glaze renders the panel. Another structure (channel inputs, a vertical rail) uses UI SDK's color picker parts with `@celados/glaze/stylex/color-picker`.",
				},
			],
		},
		{
			name: 'ColorPickerPopover',
			description:
				"`ColorPicker`'s root and panel props, plus the trigger and the popover's.",
			props: [
				{
					name: 'trigger',
					type: "'field' | 'swatch'",
					default: "'field'",
					description:
						"`field` is a bordered button with the label, the color's tile and its hex; `swatch` is the tile alone, the size of a `colorSwatch()` preset.",
				},
				{
					name: 'triggerLabel',
					type: 'string',
					description:
						"Shown before the tile on the `field` trigger, and the `swatch` trigger's accessible name (without it, the swatch is named by its color).",
				},
				{
					name: 'triggerShowValue',
					type: 'boolean',
					default: 'true',
					description: "The `field` trigger shows the color's hex.",
				},
				{
					name: 'triggerSelected',
					type: 'boolean',
					default: 'false',
					description:
						'Rings the `swatch` trigger as the chosen swatch of its row.',
				},
				{
					name: 'onRemove',
					type: '() => void',
					description:
						'Adds a remove button inside the `field` trigger that runs this without opening the panel; the panel then lines up with the whole field.',
				},
				{
					name: 'removeLabel',
					type: 'string',
					default: "'Remove color'",
					description: "The remove button's name.",
				},
				{
					name: 'open / defaultOpen / onOpenChange',
					type: 'boolean / boolean / (open, details) => void',
					description: "The popover's open state, controlled or not.",
				},
				{
					name: 'presentation',
					type: "'auto' | 'popover' | 'sheet'",
					default: "'auto'",
					description:
						'Floating beside the trigger, or a sheet from the bottom on small touch screens.',
				},
				{
					name: 'side',
					type: "'top' | 'right' | 'bottom' | 'left'",
					default: "'bottom'",
					description: "The panel's side of the trigger, flipping to fit.",
				},
				{
					name: 'align',
					type: "'start' | 'center' | 'end'",
					default: "'start'",
					description: "The panel's alignment to the trigger.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the trigger, composed after Glaze's.",
				},
				{
					name: 'children / render',
					type: '—',
					description: 'Withheld: Glaze renders the trigger and the panel.',
				},
			],
		},
	],
}

export default page
