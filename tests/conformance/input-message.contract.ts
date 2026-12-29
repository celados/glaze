import { runContract, type Contract, type Target } from './contract'

// InputMessage, from UI SDK's Textarea page
// (node_modules/@ui-sdk/solid/docs/components/textarea.md: "Accessibility",
// the submit shortcut), the createInputHistory guide (core.md, "Bring Back
// Earlier Messages"), and the WAI-ARIA APG combobox pattern's listbox popup
// with `aria-activedescendant` for the suggested prompts
// (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/): focus stays in the
// field while the arrows move the highlight.

const docs = 'UI SDK textarea.md'
const core = 'UI SDK core.md: Bring Back Earlier Messages'
const apg = 'APG combobox: listbox popup'

const message: Target = { role: 'textbox', name: 'Message' }
const send: Target = { role: 'button', name: 'Send' }
const stop: Target = { role: 'button', name: 'Stop' }
const list: Target = { role: 'listbox', name: 'Suggested prompts' }
const first: Target = {
	role: 'option',
	name: 'What is Fluid Functionalism about?',
}
const second: Target = {
	role: 'option',
	name: 'How does Micka tune the springs behind these animations?',
}

export const inputMessageContract: Contract = {
	component: 'InputMessage',
	scenarios: [
		{
			name: 'a textbox named Message; Send is disabled until there is text',
			source: `${docs}: Accessibility`,
			story: 'fluid-input-message--basic',
			steps: [
				{ expect: { target: message, value: '' } },
				{ expect: { target: send, disabled: true } },
				{ focus: message },
				{ type: 'Hi' },
				{ expect: { target: send, disabled: false } },
			],
		},
		{
			name: 'Enter sends and empties the field; Shift+Enter breaks the line',
			source: `${docs}: submitShortcut "enter"`,
			story: 'fluid-input-message--basic',
			steps: [
				{ focus: message },
				{ type: 'a' },
				{ press: 'Shift+Enter' },
				{ type: 'b' },
				{ expect: { target: message, value: 'a\nb', focused: true } },
				{ press: 'Enter' },
				{ expect: { target: message, value: '', focused: true } },
			],
		},
		{
			name: 'ArrowUp brings back the last message, ArrowDown what was typed',
			source: core,
			story: 'fluid-input-message--history',
			steps: [
				{ focus: message },
				{ type: 'draft' },
				{ press: 'ArrowUp' },
				{ expect: { target: message, value: 'Second message' } },
				{ press: 'ArrowDown' },
				{ expect: { target: message, value: 'draft' } },
			],
		},
		{
			name: 'the arrows move the suggestion highlight while focus stays in the field',
			source: `${apg}: aria-activedescendant`,
			story: 'fluid-input-message--suggestions',
			steps: [
				{ expect: { target: list, presence: 'visible' } },
				{ focus: message },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: first,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: message, focused: true } },
				{ press: 'ArrowDown' },
				{ expect: { target: second, aria: { 'aria-selected': 'true' } } },
				{ press: 'Escape' },
				{ expect: { target: second, aria: { 'aria-selected': 'false' } } },
				{
					expect: {
						target: message,
						aria: { 'aria-activedescendant': null },
					},
				},
			],
		},
		{
			name: 'Enter on a highlighted suggestion fills the field without sending',
			source: `${apg}: Enter accepts the focused option`,
			story: 'fluid-input-message--suggestions',
			steps: [
				{ focus: message },
				{ press: 'ArrowDown' },
				{ press: 'Enter' },
				{
					expect: {
						target: message,
						value: 'What is Fluid Functionalism about?',
						focused: true,
					},
				},
			],
		},
		{
			name: 'while streaming with an empty field the button is Stop',
			source: 'docs/fluid-port/input-message.md',
			story: 'fluid-input-message--streaming',
			steps: [
				{ expect: { target: stop, disabled: false } },
				{ expect: { target: send, presence: 'unmounted' } },
			],
		},
		{
			name: 'disabled: the field and Send are not operable',
			source: `${docs}: Disabled`,
			story: 'fluid-input-message--disabled',
			steps: [
				{ expect: { target: message, disabled: true } },
				{ expect: { target: send, disabled: true } },
			],
		},
	],
}

runContract(inputMessageContract)
