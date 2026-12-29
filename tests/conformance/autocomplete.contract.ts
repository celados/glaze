import { runContract, type Contract, type Target } from './contract'

// Autocomplete, from the WAI-ARIA APG combobox pattern (list autocomplete) and
// UI SDK's Autocomplete page
// (node_modules/@ui-sdk/solid/docs/components/autocomplete.md): the value is
// the text; suggestions fill it in.

const apg = 'APG combobox'
const docs = 'UI SDK autocomplete.md'
const input: Target = { role: 'combobox', name: 'Fruit' }
const story = 'fluid-autocomplete--basic'

// checkPattern runs on the closed input and on the open list (the second
// entry); with the list open it passes on 0.1.0-beta.2: the listbox Tab-stop
// rule (vercel-labs/ui#513) does not fire through the combobox check.

export const autocompleteContract: Contract = {
	component: 'Autocomplete',
	popup: { content: '[data-slot="autocomplete-content"]:not([hidden])' },
	pattern: {
		name: 'combobox',
		stories: [
			{ story, root: '[data-slot="autocomplete-input"]' },
			{
				story: 'fluid-autocomplete--inline-completion',
				root: '[data-slot="autocomplete-input"]',
				setup: [{ focus: { role: 'combobox', name: 'Fruit' } }, { type: 'a' }],
			},
		],
	},
	scenarios: [
		{
			name: 'typing suggests; Down Arrow and Enter fill the text in',
			source: `${apg}: Down Arrow, Enter; ${docs}: Type “man”, Down Arrow, Enter to fill in Mango`,
			story,
			steps: [
				{ focus: input },
				{ type: 'man' },
				{
					expect: {
						target: { role: 'option', name: 'Mango' },
						presence: 'visible',
					},
				},
				{ press: 'ArrowDown' },
				{ press: 'Enter' },
				{ expect: { target: input, focused: true, value: 'Mango' } },
			],
		},
		{
			name: 'text that matches nothing stays the value',
			source: `${docs}: anything typed is valid`,
			story,
			steps: [
				{ focus: input },
				{ type: 'Durian' },
				{ press: 'Escape' },
				{ expect: { target: input, value: 'Durian' } },
			],
		},
	],
}

runContract(autocompleteContract)
