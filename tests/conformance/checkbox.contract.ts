import { runContract, type Contract, type Target } from './contract'

// Checkbox, from the WAI-ARIA APG checkbox pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/), its mixed checkbox
// example, and UI SDK's Checkbox page
// (node_modules/@ui-sdk/solid/docs/components/checkbox.md, "Accessibility" and
// "Tested Behavior"). Where the two differ, UI SDK's documented choice is the
// contract: Enter submits the form and never toggles. Glaze adds one thing: in
// a choice card (a FieldLabel around a whole Field) Enter toggles too.

const apg = 'APG checkbox'
const mixed = 'APG checkbox, mixed example'
const docs = 'UI SDK checkbox.md'

const email: Target = { role: 'checkbox', name: 'Email updates' }
const sms: Target = { role: 'checkbox', name: 'Text messages' }
const calls: Target = { role: 'checkbox', name: 'Phone calls' }
const all: Target = { role: 'checkbox', name: 'Select all' }
const updates: Target = { role: 'checkbox', name: 'Product updates' }
const policy: Target = { role: 'checkbox', name: 'Accept the policy' }
const readOnly: Target = { role: 'checkbox', name: 'Read-only' }
const digest: Target = { role: 'checkbox', name: 'Email digest' }
const allToppings: Target = { role: 'checkbox', name: 'All toppings' }
const cheese: Target = { role: 'checkbox', name: 'Cheese' }
const olives: Target = { role: 'checkbox', name: 'Olives' }
const peppers: Target = { role: 'checkbox', name: 'Peppers' }

const standalone = 'fluid-checkbox--standalone'

export const checkboxContract: Contract = {
	component: 'Checkbox',
	pattern: {
		name: 'checkbox',
		stories: [
			{ story: standalone, root: '[data-slot="checkbox"]' },
			{ story: 'fluid-checkbox--bare', root: '[data-slot="checkbox"]' },
			// A group's root, and its rows one by one (the first row; the parent
			// row). The checker accepts the group's hidden form input since UI
			// SDK 0.1.0-beta.7 (vercel-labs/ui#512).
			{
				story: 'fluid-checkbox--fixture',
				root: '[data-slot="checkbox-group"]',
			},
			{
				story: 'fluid-checkbox--fixture',
				root: '[data-slot="checkbox-group"] [data-slot="checkbox"]',
			},
			{
				story: 'fluid-checkbox--group-parent',
				root: '[data-slot="checkbox-group"] [data-slot="checkbox"]',
			},
		],
	},
	scenarios: [
		{
			name: 'role checkbox, named by its row, aria-checked follows the state (mixed included)',
			source: `${apg}: Roles, States and Properties`,
			story: standalone,
			steps: [
				{ expect: { target: email, aria: { 'aria-checked': 'true' } } },
				{ expect: { target: sms, aria: { 'aria-checked': 'false' } } },
				{ expect: { target: all, aria: { 'aria-checked': 'mixed' } } },
			],
		},
		{
			name: 'Tab and Shift+Tab move between checkboxes, Space checks and unchecks',
			source: `${apg}: Keyboard Interaction`,
			story: standalone,
			steps: [
				{ focus: email },
				{ press: 'Tab' },
				{ expect: { target: sms, focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: email, focused: true } },
				{ press: 'Space' },
				{
					expect: {
						target: email,
						focused: true,
						aria: { 'aria-checked': 'false' },
					},
				},
				{ press: 'Space' },
				{ expect: { target: email, aria: { 'aria-checked': 'true' } } },
			],
		},
		{
			name: 'Space on a mixed checkbox checks it',
			source: `${mixed}; ${docs}: Indeterminate`,
			story: 'fluid-checkbox--indeterminate',
			steps: [
				{ focus: all },
				{ press: 'Space' },
				{ expect: { target: all, aria: { 'aria-checked': 'true' } } },
			],
		},
		{
			name: 'Enter never toggles',
			source: `${docs}: Keyboard`,
			story: standalone,
			steps: [
				{ focus: sms },
				{ press: 'Enter' },
				{
					expect: {
						target: sms,
						focused: true,
						aria: { 'aria-checked': 'false' },
					},
				},
			],
		},
		{
			name: 'Enter submits the form; a required unchecked box blocks it and takes focus',
			source: `${docs}: Keyboard, Forms, Enhancements`,
			story: 'fluid-checkbox--form',
			steps: [
				{ focus: updates },
				{ press: 'Enter' },
				{ expect: { target: updates, aria: { 'aria-checked': 'false' } } },
				{
					expect: {
						target: policy,
						focused: true,
						aria: { 'aria-checked': 'false' },
					},
				},
			],
		},
		{
			name: 'clicking the checkbox toggles it',
			source: `${docs}: Tested Behavior`,
			story: standalone,
			steps: [
				{ click: sms },
				{ expect: { target: sms, aria: { 'aria-checked': 'true' } } },
				{ click: sms },
				{ expect: { target: sms, aria: { 'aria-checked': 'false' } } },
			],
		},
		{
			name: 'a disabled checkbox cannot take focus and Tab skips it',
			source: `${docs}: Disabled`,
			story: standalone,
			steps: [
				{ expect: { target: calls, disabled: true } },
				{ focus: calls },
				{ expect: { target: calls, focused: false } },
				{ focus: sms },
				{ press: 'Tab' },
				{ expect: { target: all, focused: true } },
			],
		},
		{
			name: 'a read-only checkbox is focusable, reports it, and Space and clicks leave it',
			source: `${docs}: Read-Only`,
			story: 'fluid-checkbox--states',
			steps: [
				{ focus: readOnly },
				{
					expect: {
						target: readOnly,
						focused: true,
						aria: { 'aria-readonly': 'true', 'aria-checked': 'true' },
					},
				},
				{ press: 'Space' },
				{ expect: { target: readOnly, aria: { 'aria-checked': 'true' } } },
				{ click: readOnly },
				{ expect: { target: readOnly, aria: { 'aria-checked': 'true' } } },
			],
		},
		{
			name: 'a parent is mixed while some are checked, checks every enabled child, then unchecks them',
			source: `${mixed}; ${docs}: Parent Checkbox`,
			story: 'fluid-checkbox--group-parent',
			steps: [
				{ expect: { target: allToppings, aria: { 'aria-checked': 'mixed' } } },
				{ click: allToppings },
				{ expect: { target: allToppings, aria: { 'aria-checked': 'true' } } },
				{ expect: { target: olives, aria: { 'aria-checked': 'true' } } },
				{ click: allToppings },
				{ expect: { target: cheese, aria: { 'aria-checked': 'false' } } },
				// The disabled child keeps its value, so the parent is mixed again.
				{ expect: { target: peppers, aria: { 'aria-checked': 'true' } } },
				{ expect: { target: allToppings, aria: { 'aria-checked': 'mixed' } } },
			],
		},
		{
			name: 'in a choice card, Enter toggles like Space (Glaze)',
			source: 'Glaze: FF choice card (FieldLabel around a Field)',
			story: 'fluid-checkbox--choice-cards',
			steps: [
				{ focus: digest },
				{ press: 'Enter' },
				{ expect: { target: digest, aria: { 'aria-checked': 'true' } } },
				{ press: 'Space' },
				{ expect: { target: digest, aria: { 'aria-checked': 'false' } } },
			],
		},
	],
}

runContract(checkboxContract)
