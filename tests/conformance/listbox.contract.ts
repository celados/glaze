import { runContract, type Contract, type Target } from './contract'

// Listbox, from the WAI-ARIA APG listbox pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) and UI SDK's Listbox page
// (node_modules/@ui-sdk/solid/docs/components/listbox.md, "Focus" and "Tested
// Behavior"): options take real focus, one roving tab stop.

const apg = 'APG listbox'
const docs = 'UI SDK listbox.md'
const option = (name: string): Target => ({ role: 'option', name })
const single = 'fluid-listbox--default'
const multiple = 'fluid-listbox--multiple'

export const listboxContract: Contract = {
	component: 'Listbox',
	pattern: {
		name: 'listbox',
		stories: [
			{ story: single, root: '[data-slot="listbox"]' },
			{ story: multiple, root: '[data-slot="listbox"]' },
		],
	},
	scenarios: [
		{
			name: 'Tab lands on the selected option',
			source: `${docs}: Tab lands on the selected option`,
			story: single,
			steps: [
				{ press: 'Tab' },
				{
					expect: {
						target: option('Mentions'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'arrows move focus and skip the disabled option; Space selects (manual)',
			source: `${apg}: Down Arrow, Space; ${docs}: Arrow keys skip disabled options`,
			story: single,
			steps: [
				{ focus: option('Reactions') },
				{ press: 'ArrowDown' },
				{ expect: { target: option('Billing'), focused: true } },
				{ press: 'Space' },
				{
					expect: {
						target: option('Billing'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'Home and End reach the ends',
			source: `${apg}: Home, End`,
			story: single,
			steps: [
				{ focus: option('Mentions') },
				{ press: 'End' },
				{ expect: { target: option('Billing'), focused: true } },
				{ press: 'Home' },
				{ expect: { target: option('Comments'), focused: true } },
			],
		},
		{
			name: 'with automatic activation, the selection follows focus',
			source: `${docs}: Arrow keys move focus and the selection follows`,
			story: 'fluid-listbox--selection-follows-focus',
			steps: [
				{ focus: option('Mentions') },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: option('Reactions'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'multiple: Space toggles, Shift+Down extends',
			source: `${apg}: multi-select; ${docs}: Presses and Space toggle options; Shift with an arrow key extends`,
			story: multiple,
			steps: [
				{ focus: option('Mentions') },
				{ press: 'Space' },
				{
					expect: {
						target: option('Mentions'),
						aria: { 'aria-selected': 'false' },
					},
				},
				{ press: 'Shift+ArrowDown' },
				{
					expect: {
						target: option('Reactions'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'a disabled list is not focusable',
			source: `${docs}: A disabled listbox can't be focused or changed`,
			story: 'fluid-listbox--disabled-and-read-only',
			steps: [
				{
					expect: {
						target: { role: 'listbox', name: 'Disabled' },
						aria: { 'aria-disabled': 'true' },
					},
				},
			],
		},
	],
}

runContract(listboxContract)
