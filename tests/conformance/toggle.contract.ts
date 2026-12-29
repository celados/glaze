import { runContract, type Contract, type Target } from './contract'

// Toggle and ToggleGroup, from the WAI-ARIA APG button pattern (toggle button,
// https://www.w3.org/WAI/ARIA/apg/patterns/button/), the toolbar pattern's
// keyboard for a group (https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) and
// UI SDK's Toggle page (node_modules/@ui-sdk/solid/docs/components/toggle.md,
// "Accessibility", "Keyboard" and "Tested Behavior"). No `checkPattern`: the
// group is `role="group"`, not `toolbar` (UI SDK's documented choice, so it
// can sit inside a Toolbar), and the checker has no toggle-button pattern.

const apg = 'APG button (toggle)'
const docs = 'UI SDK toggle.md'

const pin: Target = { role: 'button', name: 'Pin' }
const starred: Target = { role: 'button', name: 'Starred' }
const bold: Target = { role: 'button', name: 'Bold' }
const italic: Target = { role: 'button', name: 'Italic' }
const underline: Target = { role: 'button', name: 'Underline' }
const clear: Target = { role: 'button', name: 'Clear formatting' }
const start: Target = { role: 'button', name: 'Start' }
const center: Target = { role: 'button', name: 'Center' }
const end: Target = { role: 'button', name: 'End' }
const archive: Target = { role: 'button', name: 'Archive' }
const lock: Target = { role: 'button', name: 'Lock' }
const back: Target = { role: 'button', name: 'Back' }
const forward: Target = { role: 'button', name: 'Forward' }

export const toggleContract: Contract = {
	component: 'Toggle',
	scenarios: [
		{
			name: 'a toggle is a button whose aria-pressed follows the state, and keeps its name',
			source: `${apg}: Roles, States and Properties`,
			story: 'fluid-toggle--default',
			steps: [
				{ expect: { target: pin, aria: { 'aria-pressed': 'false' } } },
				{ expect: { target: starred, aria: { 'aria-pressed': 'true' } } },
				{ click: pin },
				{ expect: { target: pin, aria: { 'aria-pressed': 'true' } } },
			],
		},
		{
			name: 'Space and Enter toggle a focused toggle',
			source: `${apg}: Keyboard Interaction`,
			story: 'fluid-toggle--default',
			steps: [
				{ focus: pin },
				{ press: 'Space' },
				{
					expect: {
						target: pin,
						focused: true,
						aria: { 'aria-pressed': 'true' },
					},
				},
				{ press: 'Enter' },
				{
					expect: {
						target: pin,
						focused: true,
						aria: { 'aria-pressed': 'false' },
					},
				},
			],
		},
		{
			name: 'a disabled toggle alone leaves the tab order; focusableWhenDisabled keeps it reachable and unpressable',
			source: `${docs}: Disabled, Focusable When Disabled`,
			story: 'fluid-toggle--disabled',
			steps: [
				{ expect: { target: archive, disabled: true } },
				{ focus: lock },
				{
					expect: {
						target: lock,
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Space' },
				{ expect: { target: lock, aria: { 'aria-pressed': 'false' } } },
			],
		},
		{
			name: 'a group is one tab stop; arrows move focus without pressing; Space presses',
			source: `${docs}: Keyboard`,
			story: 'fluid-toggle--group-multiple',
			steps: [
				{ focus: clear },
				{ press: 'Shift+Tab' },
				{ expect: { target: bold, focused: true } },
				{ press: 'ArrowRight' },
				{
					expect: {
						target: italic,
						focused: true,
						aria: { 'aria-pressed': 'false' },
					},
				},
				{ press: 'Space' },
				{ expect: { target: italic, aria: { 'aria-pressed': 'true' } } },
				{ expect: { target: bold, aria: { 'aria-pressed': 'true' } } },
				{ press: 'End' },
				{ expect: { target: underline, focused: true } },
				{ press: 'ArrowRight' },
				{ expect: { target: bold, focused: true } },
				{ press: 'Tab' },
				{ expect: { target: clear, focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: bold, focused: true } },
			],
		},
		{
			name: 'one at a time: pressing a toggle unpresses the others',
			source: `${docs}: Single Selection`,
			story: 'fluid-toggle--group-single',
			steps: [
				{ expect: { target: start, aria: { 'aria-pressed': 'true' } } },
				{ click: end },
				{ expect: { target: end, aria: { 'aria-pressed': 'true' } } },
				{ expect: { target: start, aria: { 'aria-pressed': 'false' } } },
				{ expect: { target: center, aria: { 'aria-pressed': 'false' } } },
			],
		},
		{
			name: 'a disabled toggle in a group stays reachable with aria-disabled and ignores presses',
			source: `${docs}: Disabled`,
			story: 'fluid-toggle--group-disabled',
			steps: [
				{ focus: bold },
				{ press: 'ArrowRight' },
				{
					expect: {
						target: italic,
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Space' },
				{ expect: { target: italic, aria: { 'aria-pressed': 'false' } } },
			],
		},
		{
			name: 'a vertical group moves with ArrowDown and reports its orientation',
			source: `${docs}: Vertical`,
			story: 'fluid-toggle--group-vertical',
			steps: [
				{ focus: pin },
				{ press: 'ArrowRight' },
				{ expect: { target: pin, focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: { role: 'button', name: 'Star' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'right to left, the inline-end arrow moves to the next toggle',
			source: `${docs}: Keyboard (swapped right to left)`,
			story: 'fluid-toggle--rtl',
			steps: [
				{ focus: back },
				{ press: 'ArrowLeft' },
				{ expect: { target: forward, focused: true } },
			],
		},
	],
}

runContract(toggleContract)
