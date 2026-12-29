import { runContract, type Contract, type Target } from './contract'

// Number Input, from the WAI-ARIA APG spinbutton pattern's keyboard model
// (https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/), which UI SDK
// follows on a native text input, and UI SDK's Number Input page
// (node_modules/@ui-sdk/solid/docs/components/number-input.md,
// "Accessibility", "Keyboard" and "Tested Behavior"). `checkPattern` has no
// spinbutton pattern, so the rules are scenarios. UI SDK renders a textbox
// where its docs promise the spinbutton role (vercel-labs/ui#494, backlog):
// the targets are textboxes until it lands.

const apg = 'APG spinbutton'
const docs = 'UI SDK number-input.md'

const tickets: Target = { role: 'textbox', name: 'Tickets' }
const price: Target = { role: 'textbox', name: 'Price' }
const age: Target = { role: 'textbox', name: 'Age' }

export const numberInputContract: Contract = {
	component: 'NumberInput',
	scenarios: [
		{
			name: 'the input is named by its field label and starts at its value',
			source: `${docs}: Field; Tested Behavior`,
			story: 'fluid-number-input--default',
			steps: [
				{
					expect: {
						target: tickets,
						value: '2',
						description: 'Drag the label to scrub.',
					},
				},
			],
		},
		{
			name: 'ArrowUp and ArrowDown step; Home and End go to the bounds',
			source: `${apg}: Keyboard Interaction; ${docs}: Keyboard`,
			story: 'fluid-number-input--default',
			steps: [
				{ focus: tickets },
				{ press: 'ArrowUp' },
				{ expect: { target: tickets, value: '3', focused: true } },
				{ press: 'ArrowDown' },
				{ press: 'ArrowDown' },
				{ expect: { target: tickets, value: '1' } },
				{ press: 'ArrowDown' },
				{ expect: { target: tickets, value: '1' } },
				{ press: 'End' },
				{ expect: { target: tickets, value: '10' } },
				{ press: 'Home' },
				{ expect: { target: tickets, value: '1', focused: true } },
			],
		},
		{
			name: 'Shift with an arrow and Page Up take the large step',
			source: `${docs}: Keyboard`,
			story: 'fluid-number-input--currency',
			steps: [
				{ focus: price },
				{ press: 'Shift+ArrowUp' },
				{ expect: { target: price, value: '$20.99' } },
				{ press: 'PageDown' },
				{ expect: { target: price, value: '$19.99' } },
				{ press: 'ArrowDown' },
				{ expect: { target: price, value: '$19.98', focused: true } },
			],
		},
		{
			name: 'Enter commits typed text, formats it and keeps focus',
			source: `${docs}: Keyboard ("Enter commits typed text")`,
			story: 'fluid-number-input--currency',
			steps: [
				{ focus: price },
				{ press: 'ControlOrMeta+a' },
				{ type: '7.5' },
				{ press: 'Enter' },
				{ expect: { target: price, value: '$7.50', focused: true } },
			],
		},
		{
			name: 'the step buttons stay out of the tab order: Tab goes to the next input',
			source: `${docs}: Keyboard ("The step buttons stay out of the Tab order")`,
			story: 'fluid-number-input--toned',
			steps: [
				{ focus: { role: 'textbox', name: 'Seats' } },
				{ press: 'Tab' },
				{
					expect: {
						target: { role: 'textbox', name: 'Right to left' },
						focused: true,
					},
				},
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: { role: 'textbox', name: 'Seats' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'a disabled input cannot be focused',
			source: `${docs}: Disabled`,
			story: 'fluid-number-input--disabled',
			steps: [
				{
					expect: {
						target: { role: 'textbox', name: 'Disabled' },
						disabled: true,
					},
				},
			],
		},
		{
			name: 'a required empty input blocks the form and takes focus',
			source: `${docs}: Validation`,
			story: 'fluid-number-input--form',
			steps: [
				{ click: { role: 'button', name: 'Continue' } },
				{ expect: { target: age, focused: true } },
			],
		},
	],
}

runContract(numberInputContract)
