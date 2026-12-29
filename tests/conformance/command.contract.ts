import { runContract, type Contract, type Target } from './contract'

// Command, from the WAI-ARIA APG combobox pattern with an always-expanded
// listbox and UI SDK's Command page
// (node_modules/@ui-sdk/solid/docs/components/command.md, "Keyboard" and
// "Tested Behavior").

const apg = 'APG combobox'
const docs = 'UI SDK command.md'
const input: Target = { role: 'combobox', name: 'Search commands' }
const option = (name: string): Target => ({ role: 'option', name })
const story = 'fluid-command--basic'

export const commandContract: Contract = {
	component: 'Command',
	pattern: {
		name: 'combobox',
		stories: [{ story, root: '[role="combobox"]' }],
	},
	scenarios: [
		{
			name: 'the field controls an always-expanded list; the first command is highlighted',
			source: `${docs}: Is a combobox that controls an always-expanded listbox; The first command is highlighted from the start`,
			story,
			steps: [
				{ expect: { target: input, aria: { 'aria-expanded': 'true' } } },
				{
					expect: {
						target: option('Calendar'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'arrows move the highlight, skip the disabled command, focus stays in the field',
			source: `${apg}: Down Arrow; ${docs}: Arrow keys skip disabled commands`,
			story,
			steps: [
				{ focus: input },
				{ press: 'ArrowDown' },
				{ press: 'ArrowDown' },
				{ expect: { target: input, focused: true } },
				{
					expect: {
						target: option('Profile'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'typing filters and highlights the best match; Escape clears the search',
			source: `${docs}: Typing keeps the commands that match; Escape clears the text`,
			story,
			steps: [
				{ focus: input },
				{ type: 'bil' },
				{
					expect: {
						target: option('Billing'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: option('Calendar'), presence: 'unmounted' } },
				{ press: 'Escape' },
				{ expect: { target: input, value: '' } },
			],
		},
		{
			name: 'a command that opens a page opens it; Backspace goes back',
			source: `${docs}: A command opens its page, and Backspace in the empty field goes back`,
			story,
			steps: [
				{ focus: input },
				{ type: 'theme' },
				{ press: 'Enter' },
				{ expect: { target: option('Light'), presence: 'visible' } },
				{ press: 'Backspace' },
				{ expect: { target: option('Light'), presence: 'unmounted' } },
			],
		},
	],
}

runContract(commandContract)
