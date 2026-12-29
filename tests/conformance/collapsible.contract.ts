import { runContract, type Contract, type Target } from './contract'

// Collapsible, from the WAI-ARIA APG disclosure pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) and UI SDK's
// Collapsible page (node_modules/@ui-sdk/solid/docs/components/collapsible.md,
// "Accessibility", "Keyboard" and "Tested Behavior"). Where UI SDK goes beyond
// the pattern (a disabled trigger stays focusable; closing with focus inside
// returns it to the trigger), its documented choice is the contract.

const apg = 'APG disclosure'
const docs = 'UI SDK collapsible.md'

const advanced: Target = { role: 'button', name: 'Advanced settings' }
const codes: Target = { role: 'button', name: 'Recovery codes' }
const done: Target = { role: 'button', name: 'Done' }
const delivery: Target = { role: 'button', name: 'Add a delivery note' }
const placeOrder: Target = { role: 'button', name: 'Place order' }
const note: Target = { role: 'textbox', name: 'Delivery note' }
const gift: Target = { role: 'button', name: 'Gift options' }
const panel: Target = { testId: 'native-panel' }
const shipping: Target = { role: 'button', name: 'Shipping' }

const trigger = '[data-slot="collapsible-trigger"]'

export const collapsibleContract: Contract = {
	component: 'Collapsible',
	pattern: {
		name: 'disclosure',
		stories: [
			{ story: 'fluid-collapsible--closed', root: trigger },
			{ story: 'fluid-collapsible--open', root: trigger },
			{ story: 'fluid-collapsible--disabled', root: trigger },
		],
	},
	scenarios: [
		{
			name: 'a button named by its label; aria-expanded follows the panel',
			source: `${apg}: Roles, States and Properties`,
			story: 'fluid-collapsible--closed',
			steps: [
				{ expect: { target: advanced, aria: { 'aria-expanded': 'false' } } },
				{ click: advanced },
				{ expect: { target: advanced, aria: { 'aria-expanded': 'true' } } },
				{ click: advanced },
				{ expect: { target: advanced, aria: { 'aria-expanded': 'false' } } },
			],
		},
		{
			name: 'the trigger controls the mounted panel',
			source: `${docs}: Accessibility (aria-controls while it's mounted)`,
			story: 'fluid-collapsible--native-props',
			steps: [
				{ click: shipping },
				{ expect: { target: shipping, controls: panel } },
				{ expect: { target: panel, presence: 'visible' } },
			],
		},
		{
			name: 'Enter and Space open and close the panel, and focus stays on the trigger',
			source: `${apg}: Keyboard Interaction; ${docs}: Keyboard`,
			story: 'fluid-collapsible--closed',
			steps: [
				{ focus: advanced },
				{ press: 'Enter' },
				{
					expect: {
						target: advanced,
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
				{ press: 'Enter' },
				{
					expect: {
						target: advanced,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ press: 'Space' },
				{
					expect: {
						target: advanced,
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
				{ press: 'Space' },
				{
					expect: {
						target: advanced,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'starts closed: the trigger controls nothing while the panel is out of the page',
			source: `${docs}: Tested Behavior (Starts closed, with the panel out of the page)`,
			story: 'fluid-collapsible--closed',
			steps: [
				{
					expect: {
						target: advanced,
						aria: { 'aria-expanded': 'false', 'aria-controls': null },
					},
				},
			],
		},
		{
			name: 'open by default: expanded, its panel shown, focus left where it was',
			source: `${docs}: Tested Behavior (It can start open)`,
			story: 'fluid-collapsible--open',
			steps: [
				{ expect: { target: advanced, aria: { 'aria-expanded': 'true' } } },
				{ expect: { focusOnBody: true } },
			],
		},
		{
			name: 'Tab moves from the open trigger into the panel',
			source: `${docs}: Keyboard (Tab); Tested Behavior (Tab moves from the open trigger into the panel)`,
			story: 'fluid-collapsible--controller',
			steps: [
				{ click: codes },
				{ focus: codes },
				{ press: 'Tab' },
				{ expect: { target: done, focused: true } },
			],
		},
		{
			name: 'Tab skips a closed panel, also one kept mounted',
			source: `${docs}: Keep Mounted; Tested Behavior (Tab skips a closed panel)`,
			story: 'fluid-collapsible--keep-mounted',
			steps: [
				{ expect: { target: note, presence: 'hidden' } },
				{ focus: delivery },
				{ press: 'Tab' },
				{ expect: { target: placeOrder, focused: true } },
			],
		},
		{
			name: 'closing the panel while focus is inside returns focus to the trigger',
			source: `${docs}: Accessibility; Enhancements`,
			story: 'fluid-collapsible--controller',
			steps: [
				{ click: codes },
				{ focus: done },
				{ press: 'Enter' },
				{
					expect: {
						target: codes,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'a disabled trigger stays focusable, says so, and never opens',
			source: `${docs}: Disabled`,
			story: 'fluid-collapsible--disabled',
			steps: [
				{ focus: gift },
				{
					expect: {
						target: gift,
						focused: true,
						aria: { 'aria-disabled': 'true', 'aria-expanded': 'false' },
					},
				},
				{ press: 'Enter' },
				{ press: 'Space' },
				{ expect: { target: gift, aria: { 'aria-expanded': 'false' } } },
			],
		},
	],
}

runContract(collapsibleContract)
