import { runContract, type Contract, type Target } from './contract'

// Trigger Menu, from UI SDK's Trigger Menu page
// (node_modules/@ui-sdk/solid/docs/components/trigger-menu.md,
// "Accessibility", "Keyboard" and "Tested Behavior") and the APG combobox
// pattern for the single-line `<input>` (https://www.w3.org/WAI/ARIA/apg/
// patterns/combobox/). A `<textarea>` stays a textbox, the only role ARIA
// allows it; focus stays in the field while the arrows move the highlight.
// checkPattern runs on the open list only: closed, the input is a combobox that
// opens on a typed trigger, not on Down Arrow (the page's Keyboard table), so
// the checker's "ArrowDown should open its popup" does not apply.

const apg = 'APG combobox'
const docs = 'UI SDK trigger-menu.md'

const story = 'fluid-trigger-menu--mentions'
const field: Target = { role: 'textbox', name: 'Message' }
const option = (name: string): Target => ({ role: 'option', name })

export const triggerMenuContract: Contract = {
	component: 'TriggerMenu',
	directions: ['ltr', 'rtl'],
	popup: { content: '[data-slot="trigger-menu-content"]' },
	pattern: {
		name: 'combobox',
		stories: [
			{
				story: 'fluid-trigger-menu--single-line',
				root: '[data-slot="trigger-menu-input"][data-open]',
				setup: [
					{ focus: { role: 'combobox', name: 'Task' } },
					{ type: '@' },
					{ press: 'ArrowDown' },
				],
			},
		],
	},
	scenarios: [
		{
			name: 'a textarea stays a textbox and controls the list while open',
			source: `${docs}: "A textarea stays a textbox, without aria-expanded, and controls the list while open"`,
			story,
			steps: [
				{ focus: field },
				{ expect: { target: field, aria: { 'aria-expanded': null } } },
				{ type: '@' },
				{
					expect: {
						target: field,
						focused: true,
						aria: { 'aria-expanded': null },
						controls: { role: 'listbox', name: 'Message' },
					},
				},
			],
		},
		{
			name: 'typing a trigger opens every item; typing after it filters',
			source: `${docs}: "Typing a trigger opens the list with every item", "Typing after the trigger filters the list"`,
			story,
			steps: [
				{ focus: field },
				{ type: '@' },
				{ expect: { target: option('Tomasz Wójcik'), presence: 'visible' } },
				{ type: 'wr' },
				{ expect: { target: option('Wren Takahashi'), presence: 'visible' } },
				{ expect: { target: option('Tomasz Wójcik'), presence: 'unmounted' } },
			],
		},
		{
			name: 'aria-activedescendant waits for an arrow key, which moves the highlight; focus stays in the field',
			source: `${docs}: "Aria-activedescendant waits for an arrow key and clears on the next edit"`,
			story,
			steps: [
				{ focus: field },
				{ type: '@' },
				{ expect: { target: field, aria: { 'aria-activedescendant': null } } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: option('Inès Moreau'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: field, focused: true } },
			],
		},
		{
			name: 'Enter inserts the highlighted item with a space',
			source: `${docs}: "The first match is highlighted, and Enter inserts it with a space"`,
			story,
			steps: [
				{ focus: field },
				{ type: '@ho' },
				{ press: 'Enter' },
				{ expect: { target: field, focused: true, value: '@Hollis Grant ' } },
			],
		},
		{
			name: 'Escape closes the list and keeps the text and focus',
			source: `${docs}: Keyboard, Escape`,
			story,
			steps: [
				{ focus: field },
				{ type: '@ka' },
				{ press: 'Escape' },
				{ settle: true },
				{
					expect: {
						target: { role: 'listbox', name: 'Message' },
						presence: 'unmounted',
					},
				},
				{ expect: { target: field, focused: true, value: '@ka' } },
			],
		},
		{
			name: 'a disabled row can be highlighted but not chosen',
			source: `${docs}: "A disabled item can be highlighted but not chosen"`,
			story: 'fluid-trigger-menu--rows',
			steps: [
				{ focus: { role: 'textbox', name: 'Message' } },
				{ type: '@' },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: option('Inès Moreau'),
						aria: { 'aria-disabled': 'true', 'aria-selected': 'true' },
					},
				},
				{ press: 'Enter' },
				{
					expect: { target: { role: 'textbox', name: 'Message' }, value: '@' },
				},
			],
		},
		{
			name: 'an input is a combobox that says whether it is expanded',
			source: `${apg}: aria-expanded; ${docs}: "An input is a combobox that says whether it's expanded"`,
			story: 'fluid-trigger-menu--single-line',
			steps: [
				{
					expect: {
						target: { role: 'combobox', name: 'Task' },
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ focus: { role: 'combobox', name: 'Task' } },
				{ type: '@' },
				{
					expect: {
						target: { role: 'combobox', name: 'Task' },
						aria: { 'aria-expanded': 'true' },
					},
				},
			],
		},
	],
}

runContract(triggerMenuContract)
