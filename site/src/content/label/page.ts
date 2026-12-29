import type { DocPageData } from '../types'

import Controls from './examples/controls'
import controls from './examples/controls.tsx?code'
import Input from './examples/input'
import input from './examples/input.tsx?code'
import Muted from './examples/muted'
import muted from './examples/muted.tsx?code'
import Switch from './examples/switch'
import switchCode from './examples/switch.tsx?code'

const page: DocPageData = {
	intro: `A control's visible name. Point \`for\` at the control's \`id\`, or wrap the
control. A press reaches the control as a native label's would: it focuses a
field, checks a checkbox or a switch, or focuses a group's checked radio. Inside
a [Field](/docs/field), use \`FieldLabel\`: it does this and wires the
description and errors too.`,
	sections: [
		{
			title: 'Basic',
			text: 'A native input, named and focused through `for`.',
			example: { Component: Input, code: input },
		},
		{
			title: 'Any control',
			text: "`for` names controls a native label cannot: a radio group (a press focuses its checked radio) and a slider's thumb.",
			example: { Component: Controls, code: controls },
		},
		{
			title: 'Beside a switch',
			text: 'A press on the label toggles the switch. Wrapped, the control comes first, one gap from the text, and needs no `id`.',
			example: { Component: Switch, code: switchCode },
		},
		{
			title: 'Muted',
			text: "`muted` takes the muted ink of a Field's label, for a label above its control.",
			example: { Component: Muted, code: muted },
		},
	],
	design: `- The control label of the Slider and the Switch row: body size, foreground ink, regular weight.
- \`muted\` is the Field's label above a text control; beside a control a label reads as the control's own text, in full foreground.
- A label that wraps its control lays them out in a row, the control first, one gap apart. A double click never selects the label's text.`,
	api: [
		{
			name: 'Label',
			sdk: 'label',
			props: [
				{
					name: 'muted',
					type: 'boolean',
					default: 'false',
					description:
						"The muted ink of a Field's label, for a label above its control.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the label, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
