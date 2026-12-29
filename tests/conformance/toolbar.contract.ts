import { runContract, type Contract, type Target } from './contract'

// Toolbar, from the APG toolbar pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) and UI SDK's Toolbar
// page (node_modules/@ui-sdk/solid/docs/components/toolbar.md, "Keyboard",
// "Disabled", "Loop", "Controller" and "Tested Behavior"). Arrows are written
// as InlineStart / InlineEnd so the scenarios run right to left too.

const apg = 'APG toolbar'
const docs = 'UI SDK toolbar.md'
const root = '[data-slot="toolbar"]'

const btn = (name: string): Target => ({ role: 'button', name })

export const toolbarContract: Contract = {
	component: 'Toolbar',
	directions: ['ltr', 'rtl'],
	pattern: {
		name: 'toolbar',
		stories: [
			{ story: 'fluid-toolbar--basic', root },
			{ story: 'fluid-toolbar--groups', root },
			{ story: 'fluid-toolbar--vertical', root },
			{ story: 'fluid-toolbar--disabled', root },
			{ story: 'fluid-toolbar--field', root },
		],
	},
	scenarios: [
		{
			name: 'the toolbar is named and horizontal',
			source: `${apg}: role toolbar, aria-label; ${docs}: Tested Behavior, "The toolbar is named and has a horizontal orientation"`,
			story: 'fluid-toolbar--basic',
			steps: [
				{
					expect: {
						target: { role: 'toolbar', name: 'Formatting' },
						aria: { 'aria-orientation': 'horizontal' },
					},
				},
			],
		},
		{
			name: 'the arrows move through every item and wrap; Home and End go to the ends',
			source: `${apg}: Keyboard Interaction (Left/Right Arrow, Home, End); ${docs}: "ArrowRight on the last item wraps to the first, and ArrowLeft back"`,
			story: 'fluid-toolbar--basic',
			steps: [
				{ focus: btn('Undo') },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Redo'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Bold'), focused: true } },
				{ press: 'End' },
				{ expect: { target: btn('Insert link'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Undo'), focused: true } },
				{ press: 'InlineStart' },
				{ expect: { target: btn('Insert link'), focused: true } },
				{ press: 'Home' },
				{ expect: { target: btn('Undo'), focused: true } },
			],
		},
		{
			name: 'moving focus never presses a toggle; Space does',
			source: `${docs}: Tested Behavior, "Arrow keys never press a toggle, and Space and Enter do"`,
			story: 'fluid-toolbar--basic',
			steps: [
				{ focus: btn('Redo') },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Bold'), aria: { 'aria-pressed': 'false' } } },
				{ press: 'Space' },
				{ expect: { target: btn('Bold'), aria: { 'aria-pressed': 'true' } } },
			],
		},
		{
			name: 'one tab stop: Tab comes back to the item focused last',
			source: `${apg}: "the toolbar is a single tab stop"; ${docs}: Tested Behavior, "Tab comes back to the item focused last"`,
			story: 'fluid-toolbar--controller',
			steps: [
				{ focus: btn('Focus toolbar') },
				{ press: 'Tab' },
				{ expect: { target: btn('Cut'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Copy'), focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: btn('Focus toolbar'), focused: true } },
				{ press: 'Tab' },
				{ expect: { target: btn('Copy'), focused: true } },
			],
		},
		{
			name: 'the controller focuses the item that holds the tab stop',
			source: `${docs}: Controller, "Its focus() moves focus to the item focused last"`,
			story: 'fluid-toolbar--controller',
			steps: [
				{ click: btn('Focus toolbar') },
				{ expect: { target: btn('Cut'), focused: true } },
			],
		},
		{
			name: 'a disabled button stays reachable and says so; one not focusable when disabled is skipped',
			source: `${docs}: Disabled, "Archive, which is disabled but focusable. Delete is skipped"`,
			story: 'fluid-toolbar--disabled',
			steps: [
				{ focus: btn('Reply') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: btn('Archive'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'InlineEnd' },
				{
					expect: {
						target: btn('Up'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
			],
		},
		{
			name: 'a menu trigger opens with Down, and Escape returns focus to it',
			source: `${docs}: Menus, "Focus Share and press Down … Escape closes the menu and returns focus to Share"`,
			story: 'fluid-toolbar--with-menu',
			steps: [
				{ focus: btn('Save') },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Share'), focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: { role: 'menuitem', name: 'Email' },
						focused: true,
					},
				},
				{ press: 'Escape' },
				{ expect: { target: btn('Share'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Print'), focused: true } },
			],
		},
		{
			name: 'a field keeps Home and End for its caret',
			source: `${docs}: Tested Behavior, "A text field keeps Home and End for its caret"`,
			story: 'fluid-toolbar--field',
			steps: [
				{ focus: { role: 'textbox', name: 'Find' } },
				{ type: 'abc' },
				{ press: 'Home' },
				{
					expect: { target: { role: 'textbox', name: 'Find' }, focused: true },
				},
			],
		},
		{
			name: 'a vertical toolbar moves with Up and Down',
			source: `${apg}: vertical toolbar uses Up/Down Arrow; ${docs}: Vertical, "ArrowDown and ArrowUp move between items"`,
			story: 'fluid-toolbar--vertical',
			steps: [
				{
					expect: {
						target: { role: 'toolbar', name: 'Tools' },
						aria: { 'aria-orientation': 'vertical' },
					},
				},
				{ focus: btn('Draw') },
				{ press: 'ArrowDown' },
				{ expect: { target: btn('Duplicate'), focused: true } },
				{ press: 'ArrowUp' },
				{ expect: { target: btn('Draw'), focused: true } },
			],
		},
		{
			name: 'with loop off the arrows stop at the ends',
			source: `${docs}: Loop, "Focus Last and press Right. Focus stays there"`,
			story: 'fluid-toolbar--no-loop',
			steps: [
				{ focus: btn('First') },
				{ press: 'End' },
				{ expect: { target: btn('Last'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: btn('Last'), focused: true } },
			],
		},
		{
			name: 'a disabled toolbar keeps one tab stop, and every item says it is disabled',
			source: `${docs}: Tested Behavior, "A disabled toolbar keeps one tab stop, and every item says it's disabled"`,
			story: 'fluid-toolbar--all-disabled',
			steps: [
				{ focus: btn('Bold') },
				{
					expect: {
						target: btn('Bold'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{
					expect: {
						target: { role: 'textbox', name: 'Find' },
						aria: { 'aria-disabled': 'true' },
					},
				},
			],
		},
		{
			name: 'a group of buttons is named',
			source: `${docs}: Tested Behavior, "A group of buttons is named"`,
			story: 'fluid-toolbar--groups',
			steps: [
				{
					expect: {
						target: { role: 'group', name: 'History' },
						presence: 'visible',
					},
				},
			],
		},
	],
}

runContract(toolbarContract)
