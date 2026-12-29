import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Bounds from './examples/bounds'
import bounds from './examples/bounds.tsx?code'
import Channels from './examples/channels'
import channels from './examples/channels.tsx?code'
import Field from './examples/field'
import field from './examples/field.tsx?code'
import Format from './examples/format'
import format from './examples/format.tsx?code'
import Invalid from './examples/invalid'
import invalid from './examples/invalid.tsx?code'
import Locale from './examples/locale'
import locale from './examples/locale.tsx?code'
import Scrub from './examples/scrub'
import scrub from './examples/scrub.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro: `\`NumberInputGroup\` is the box: it holds the input and the − and + buttons.
An optional \`NumberInputScrubArea\` is a handle to drag. The value is a number,
or \`null\` when empty; it is committed on Enter, blur, a released button or the
end of a scrub, and a \`name\` submits it unformatted with a native form.`,
	sections: [
		{
			title: 'Basic',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With Field',
			text: 'In a [Field](/docs/field), the label and the description name and describe the input.',
			example: { Component: Field, code: field },
		},
		{
			title: 'Scrub label',
			text: 'Drag the label sideways to change the value, one step every 4px (`pixelsPerStep`). Hold Shift for steps of ten, Alt for tenths.',
			example: { Component: Scrub, code: scrub },
		},
		{
			title: 'Format',
			text: '3 formats from `Intl.NumberFormat`. Typed text is read back the same way, so $1,200 and 25% both parse.',
			example: { Component: Format, code: format },
		},
		{
			title: 'Min, max and step',
			text: "Steps land on the step's grid, and each button disables at its bound. Home and End jump to the bounds.",
			example: { Component: Bounds, code: bounds },
		},
		{
			title: 'States',
			text: 'Disabled is dimmed and unfocusable. Without the − and + buttons the box holds the input alone, and the arrow keys still step.',
			example: { Component: States, code: states },
		},
		{
			title: 'Invalid and read-only',
			text: 'A field your code marks invalid shows the danger ring and its error. Read-only is focusable and unchanged.',
			example: { Component: Invalid, code: invalid },
		},
		{
			title: 'Locale',
			text: "`locale` reads and writes the value that locale's way.",
			example: { Component: Locale, code: locale },
		},
		{
			title: 'Scrub handles',
			text: "A design tool's channels: a letter inside each box is its scrub handle.",
			example: { Component: Channels, code: channels },
		},
	],
	design: `- The box is the shared field frame, Input's own: a hairline ring at rest, the hover fill, the neutral foreground/40 focus ring, the danger ring while invalid, and the pressed fill while a scrub changes the value.
- Figures are tabular, so a stepped value never moves its neighbors.
- The − and + buttons are quiet glyph buttons inside the box, out of the tab order (the arrow keys already step). Each disables at its bound instead of doing nothing, and repeats while held.
- Steps land on the grid of the step, counted from \`min\` (or 0): from 12 with step 5, + gives 15 and − gives 10. Shift takes \`largeStep\` (10 × step) and Alt \`smallStep\` (step / 10), on the keys, the buttons and the scrub alike; Page Up and Page Down take the large step, Home and End jump to \`min\` and \`max\` when set.
- The value is a number; the text is \`Intl.NumberFormat\` of it. Typed text is parsed in the field's locale when it is committed (currency symbols, units and % read back; a percent format reads 50 as 0.5), then clamped and snapped to the step.
- The scrub handle shows a resize cursor; while the pointer is locked during a scrub, Glaze draws its own cursor.`,
	api: [
		{
			name: 'NumberInput',
			sdk: 'number-input',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the input to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
		{
			name: 'NumberInputGroup',
			sdk: 'number-input',
			props: [
				{
					name: 'render',
					type: '—',
					description:
						'Withheld: Glaze renders the group as the field box. A group of another element uses `@celados/glaze/primitives/number-input`.',
				},
			],
		},
		{
			name: 'NumberInputControl',
			sdk: 'number-input',
			props: [
				{
					name: 'suffix',
					type: 'string',
					description:
						'Muted text after the value inside the box (a unit Intl has no name for, such as `"shares"`), outside the accessible name.',
				},
			],
		},
		{
			name: 'NumberInputDecrement / NumberInputIncrement',
			sdk: 'number-input',
			props: [
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze draws the minus or plus. Named "Decrease" / "Increase" unless `aria-label` says otherwise.',
				},
			],
		},
	],
}

export default page
