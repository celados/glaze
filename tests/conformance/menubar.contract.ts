import { runContract, type Contract, type Target } from './contract'

// Menubar, from the WAI-ARIA APG menubar pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) and UI SDK's Menubar page
// (node_modules/@ui-sdk/solid/docs/components/menubar.md, "Keyboard" and
// "Tested Behavior"). UI SDK moves real focus between triggers and rows.

const apg = 'APG menubar'
const docs = 'UI SDK menubar.md'

const fixture = 'fluid-menubar--basic'
const content = '[data-slot="menu-content"]'
const bar: Target = { role: 'menubar', name: 'Application' }
const item = (name: string): Target => ({ role: 'menuitem', name })

export const menubarContract: Contract = {
	component: 'Menubar',
	directions: ['ltr', 'rtl'],
	popup: { content },
	pattern: {
		name: 'menubar',
		stories: [
			{ story: fixture, root: '[data-slot="menubar"]' },
			{
				story: 'fluid-menubar--vertical',
				root: '[data-slot="menubar"]',
			},
		],
	},
	scenarios: [
		{
			name: 'the bar is named and horizontal; its triggers are menu items that open menus',
			source: `${apg}: role menubar, aria-orientation; ${docs}: "The menubar is named, and its triggers are menu items that open menus"`,
			story: fixture,
			steps: [
				{ expect: { target: bar, aria: { 'aria-orientation': 'horizontal' } } },
				{
					expect: {
						target: item('File'),
						aria: { 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'one tab stop on the first trigger; the arrows move between triggers and wrap; Home and End jump',
			source: `${apg}: Tab, Right/Left Arrow, Home, End`,
			story: fixture,
			steps: [
				{ focus: item('File') },
				{ press: 'InlineEnd' },
				{ expect: { target: item('Edit'), focused: true } },
				{ press: 'End' },
				{ expect: { target: item('View'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: item('File'), focused: true } },
				{ press: 'InlineStart' },
				{ expect: { target: item('View'), focused: true } },
				{ press: 'Home' },
				{ expect: { target: item('File'), focused: true } },
			],
		},
		{
			name: 'Down, Enter and Space open a menu on its first row; Up on its last',
			source: `${apg}: Down Arrow, Enter, Space, Up Arrow on a menubar item`,
			story: fixture,
			steps: [
				{ focus: item('File') },
				{ press: 'ArrowDown' },
				{ expect: { target: item('New Document'), focused: true } },
				{ press: 'Escape' },
				{ settle: true },
				{ press: 'Enter' },
				{ expect: { target: item('New Document'), focused: true } },
				{ press: 'Escape' },
				{ settle: true },
				{ press: 'Space' },
				{ expect: { target: item('New Document'), focused: true } },
				{ press: 'Escape' },
				{ settle: true },
				{ press: 'ArrowUp' },
				{ expect: { target: item('Print…'), focused: true } },
			],
		},
		{
			name: 'Escape closes the menu and returns focus to its trigger',
			source: `${apg}: Escape; ${docs}: "Escape closes the menu and focuses its trigger"`,
			story: fixture,
			setup: [{ focus: item('Edit') }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'Escape' },
				{
					expect: {
						target: { role: 'menu', name: 'Edit' },
						presence: 'unmounted',
					},
				},
				{ expect: { target: item('Edit'), focused: true } },
			],
		},
		{
			name: 'in an open menu, Right moves to the next menu and opens it',
			source: `${apg}: Right Arrow in a menu opens the next menubar item's menu`,
			story: fixture,
			setup: [{ focus: item('Edit') }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'InlineEnd' },
				{
					expect: {
						target: { role: 'menuitemcheckbox', name: 'Show Ruler' },
						focused: true,
					},
				},
				{ expect: { target: item('View'), aria: { 'aria-expanded': 'true' } } },
			],
		},
		{
			name: 'Shift+Tab in an open menu closes it and leaves the bar',
			source: `${docs}: Keyboard, "Tab / Shift+Tab: Close and leave the bar"`,
			story: 'fluid-menubar--controller',
			setup: [{ focus: item('File') }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'Shift+Tab' },
				{ settle: true },
				{
					expect: {
						target: { role: 'menu', name: 'File' },
						presence: 'unmounted',
					},
				},
				{
					expect: {
						target: { role: 'button', name: 'Focus menubar' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'a disabled trigger stays reachable and says so',
			source: `${docs}: Disabled, "A disabled trigger stays focusable with aria-disabled"`,
			story: 'fluid-menubar--disabled',
			steps: [
				{ focus: item('File') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: item('Share'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Enter' },
				{ expect: { target: item('Email link'), presence: 'unmounted' } },
			],
		},
		{
			name: 'vertical: Down and Up move between triggers',
			source: `${apg}: a vertical menubar uses Down/Up Arrow; ${docs}: Vertical`,
			story: 'fluid-menubar--vertical',
			steps: [
				{
					expect: {
						target: { role: 'menubar', name: 'Mailboxes' },
						aria: { 'aria-orientation': 'vertical' },
					},
				},
				{ focus: item('Inbox') },
				{ press: 'ArrowDown' },
				{ expect: { target: item('Drafts'), focused: true } },
				{ press: 'ArrowUp' },
				{ expect: { target: item('Inbox'), focused: true } },
			],
		},
	],
}

runContract(menubarContract)
