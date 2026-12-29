import { runContract, type Contract } from './contract'

// Label, from HTML's `<label>` and UI SDK's Label page
// (node_modules/@ui-sdk/solid/docs/components/label.md, "Accessibility" and
// "Tested Behavior"): it names a control by `for` or by wrapping it, and a
// press does what a native label's does. The APG has no label pattern.

const docs = 'UI SDK label.md'

export const labelContract: Contract = {
	component: 'Label',
	scenarios: [
		{
			name: 'a label names a native input, and a press focuses it',
			source: `${docs}: Tested Behavior, "A label names a native input, and a press focuses it"`,
			story: 'fluid-label--input',
			steps: [
				{ click: { text: 'Email' } },
				{
					expect: { target: { role: 'textbox', name: 'Email' }, focused: true },
				},
			],
		},
		{
			name: 'a label names a radio group, and a press focuses its checked radio',
			source: `${docs}: Tested Behavior, "A label names a radio group, and a press focuses its checked radio"`,
			story: 'fluid-label--radio-group-label',
			steps: [
				{
					expect: {
						target: { role: 'radiogroup', name: 'Shipping speed' },
						presence: 'visible',
					},
				},
				{ click: { text: 'Shipping speed' } },
				{
					expect: { target: { role: 'radio', name: 'Express' }, focused: true },
				},
			],
		},
		{
			name: 'a label for a slider names its thumb, and a press focuses it',
			source: `${docs}: Tested Behavior, "A label for a slider names its thumb, and a press focuses it"`,
			story: 'fluid-label--slider-label',
			steps: [
				{ click: { text: 'Volume' } },
				{
					expect: { target: { role: 'slider', name: 'Volume' }, focused: true },
				},
			],
		},
		{
			name: 'a press on the label beside a switch toggles it',
			source: `${docs}: Switch, "A press on the label turns the switch on and off"`,
			story: 'fluid-label--switch-label',
			steps: [
				{ click: { text: 'Email me product updates' } },
				{
					expect: {
						target: { role: 'switch', name: 'Email me product updates' },
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
		{
			name: 'a label around a control names it, and a press toggles it',
			source: `${docs}: Tested Behavior, "A label around a checkbox names it, and a press toggles it"`,
			story: 'fluid-label--wrapping',
			steps: [
				{ click: { text: 'Dark mode' } },
				{
					expect: {
						target: { role: 'switch', name: 'Dark mode' },
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
		{
			name: 'a press on the label of a disabled group moves no focus',
			source: `${docs}: Tested Behavior, "A press on the label of a disabled group moves no focus"`,
			story: 'fluid-label--disabled',
			steps: [
				{ click: { text: 'Shipping speed' } },
				{ expect: { focusOnBody: true } },
			],
		},
	],
}

runContract(labelContract)
