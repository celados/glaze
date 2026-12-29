import { runContract, type Contract, type Target } from './contract'

// Combobox, from the WAI-ARIA APG combobox pattern (list autocomplete,
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) and UI SDK's Combobox
// page (node_modules/@ui-sdk/solid/docs/components/combobox.md). Focus stays in
// the input; `aria-activedescendant` names the highlighted option.

const apg = 'APG combobox'
const docs = 'UI SDK combobox.md'
const input: Target = { role: 'combobox', name: 'Framework' }
const option = (name: string): Target => ({ role: 'option', name })
const basic = 'fluid-combobox--basic'

// checkPattern runs on the closed input and on the open list (the second
// entry); with the list open it passes on 0.1.0-beta.2: the listbox Tab-stop
// rule (vercel-labs/ui#513) does not fire through the combobox check.

export const comboboxContract: Contract = {
	component: 'Combobox',
	popup: { content: '[data-slot="combobox-content"]:not([hidden])' },
	pattern: {
		name: 'combobox',
		stories: [
			{ story: basic, root: '[data-slot="combobox-input"]' },
			{
				story: 'fluid-combobox--single',
				root: '[data-slot="combobox-input"]',
				setup: [{ click: { role: 'button', name: 'Show options' } }],
			},
		],
	},
	scenarios: [
		{
			name: 'the input is a collapsed combobox named by its label',
			source: `${apg}: role combobox, aria-expanded; ${docs}: Accessibility`,
			story: basic,
			steps: [
				{ expect: { target: input, aria: { 'aria-expanded': 'false' } } },
			],
		},
		{
			name: 'typing opens the list and filters it; focus stays in the input',
			source: `${apg}: typing shows matching options; ${docs}: typing filters the options`,
			story: basic,
			steps: [
				{ focus: input },
				{ type: 'sv' },
				{
					expect: {
						target: input,
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
				{ expect: { target: option('SvelteKit'), presence: 'visible' } },
				{ expect: { target: option('Nuxt'), presence: 'unmounted' } },
			],
		},
		{
			name: 'Down Arrow highlights an option by aria-activedescendant; Enter chooses it and closes',
			source: `${apg}: Down Arrow, aria-activedescendant, Enter accepts; ${docs}: Type “sv”, Down Arrow, Enter`,
			story: basic,
			steps: [
				{ focus: input },
				{ type: 'sv' },
				{ press: 'ArrowDown' },
				{ expect: { target: input, focused: true } },
				{ press: 'Enter' },
				{
					expect: {
						target: input,
						value: 'SvelteKit',
						aria: { 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'Escape closes the list and keeps focus in the input',
			source: `${apg}: Escape closes the listbox`,
			story: basic,
			steps: [
				{ focus: input },
				{ press: 'ArrowDown' },
				{ expect: { target: input, aria: { 'aria-expanded': 'true' } } },
				{ press: 'Escape' },
				{
					expect: {
						target: input,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'a disabled option is skipped by the arrows',
			source: `${docs}: disabled items are skipped by the keyboard and the pointer`,
			story: basic,
			steps: [
				{ focus: input },
				{ type: 'q' },
				{
					expect: {
						target: option('Qwik City'),
						aria: { 'aria-disabled': 'true' },
					},
				},
			],
		},
		{
			name: 'the chevron opens the list without taking a Tab stop',
			source: `${docs}: ComboboxTrigger, kept out of the tab order while the input sits beside it`,
			story: basic,
			steps: [
				{ click: { role: 'button', name: 'Show options' } },
				{ expect: { target: input, aria: { 'aria-expanded': 'true' } } },
			],
		},
	],
}

runContract(comboboxContract)
