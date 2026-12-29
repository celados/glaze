import { runContract, type Contract, type Target } from './contract'

// Menu, from the WAI-ARIA APG menu button and menu patterns
// (https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/,
// https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) and UI SDK's Menu page
// (node_modules/@ui-sdk/solid/docs/components/menu.md, "Keyboard"). Not
// recorded from the old implementation. UI SDK moves real focus to the rows.

const apgButton = 'APG menu button'
const apgMenu = 'APG menu'
const docs = 'UI SDK menu.md'

const actions: Target = { role: 'button', name: 'Actions' }
const menu: Target = { role: 'menu', name: 'Actions' }
const item = (name: string): Target => ({ role: 'menuitem', name })

const fixture = 'fluid-menu--basic'
const content = '[data-slot="menu-content"]'

export const menuContract: Contract = {
	component: 'Menu',
	popup: { content },
	pattern: {
		name: 'menu',
		stories: [
			{
				story: fixture,
				setup: [{ focus: actions }, { press: 'Enter' }],
				root: content,
				focus: item('Rename'),
			},
			{
				story: 'fluid-menu--checkbox-and-radio',
				setup: [
					{ focus: { role: 'button', name: 'View' } },
					{ press: 'Enter' },
				],
				root: content,
				focus: { role: 'menuitemcheckbox', name: 'Toolbar' },
			},
		],
	},
	scenarios: [
		{
			name: 'the trigger is a menu button, collapsed',
			source: `${apgButton}: aria-haspopup menu, aria-expanded`,
			story: fixture,
			steps: [
				{
					expect: {
						target: actions,
						aria: { 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'Enter opens it with focus on the first row',
			source: `${apgButton}: Enter opens the menu and focuses the first item`,
			story: fixture,
			steps: [
				{ focus: actions },
				{ press: 'Enter' },
				{ expect: { target: menu, presence: 'visible' } },
				{ expect: { target: actions, aria: { 'aria-expanded': 'true' } } },
				{ expect: { target: item('Rename'), focused: true } },
			],
		},
		{
			name: 'ArrowDown opens it on the first row, ArrowUp on the last',
			source: `${apgButton}: Down Arrow / Up Arrow open and focus the first / last item`,
			story: fixture,
			steps: [
				{ focus: actions },
				{ press: 'ArrowDown' },
				{ expect: { target: item('Rename'), focused: true } },
				{ press: 'Escape' },
				{ settle: true },
				{ press: 'ArrowUp' },
				{ expect: { target: item('Delete'), focused: true } },
			],
		},
		{
			name: 'the arrows move between rows, stop on the disabled one and wrap; Home and End jump',
			source: `${apgMenu}: Down/Up Arrow, Home, End; ${docs}: disabled items remain focusable`,
			story: fixture,
			setup: [{ focus: actions }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'ArrowDown' },
				{ expect: { target: item('Duplicate'), focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: item('Share'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'ArrowDown' },
				{ expect: { target: item('Delete'), focused: true } },
				{ press: 'ArrowDown' },
				{ expect: { target: item('Rename'), focused: true } },
				{ press: 'End' },
				{ expect: { target: item('Delete'), focused: true } },
				{ press: 'Home' },
				{ expect: { target: item('Rename'), focused: true } },
			],
		},
		{
			name: 'typing a letter moves to the next row starting with it',
			source: `${apgMenu}: type-ahead`,
			story: fixture,
			setup: [{ focus: actions }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ type: 'd' },
				{ expect: { target: item('Duplicate'), focused: true } },
			],
		},
		{
			name: 'Escape closes it and returns focus to the trigger',
			source: `${apgMenu}: Escape closes the menu and returns focus to the button`,
			story: fixture,
			setup: [{ focus: actions }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: menu, presence: 'unmounted' } },
				{ expect: { target: actions, focused: true } },
			],
		},
		{
			name: 'Enter on a row runs it, closes the menu and returns focus',
			source: `${apgMenu}: Enter activates the item and closes the menu`,
			story: fixture,
			setup: [{ focus: actions }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'ArrowDown' },
				{ press: 'Enter' },
				{ settle: true },
				{ expect: { target: menu, presence: 'unmounted' } },
				{ expect: { target: actions, focused: true } },
			],
		},
		{
			name: 'Space on a checkbox row toggles it and keeps the menu open',
			source: `${apgMenu}: Space toggles a menuitemcheckbox; ${docs}`,
			story: 'fluid-menu--checkbox-and-radio',
			setup: [
				{ focus: { role: 'button', name: 'View' } },
				{ press: 'Enter' },
				{ settle: true },
			],
			steps: [
				{
					expect: {
						target: { role: 'menuitemcheckbox', name: 'Toolbar' },
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'Space' },
				{
					expect: {
						target: { role: 'menuitemcheckbox', name: 'Toolbar' },
						aria: { 'aria-checked': 'false' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'a submenu opens with ArrowRight on its first row and closes with ArrowLeft',
			source: `${apgMenu}: Right Arrow opens a submenu, Left Arrow closes it`,
			story: 'fluid-menu--submenus',
			setup: [
				{ focus: { role: 'button', name: 'File' } },
				{ press: 'Enter' },
				{ settle: true },
			],
			steps: [
				{ press: 'ArrowDown' },
				{ expect: { target: item('Share'), focused: true } },
				{ press: 'ArrowRight' },
				{ expect: { target: item('Copy link'), focused: true } },
				{
					expect: { target: item('Share'), aria: { 'aria-expanded': 'true' } },
				},
				{ press: 'ArrowLeft' },
				{ expect: { target: item('Share'), focused: true } },
			],
		},
	],
}

runContract(menuContract)
