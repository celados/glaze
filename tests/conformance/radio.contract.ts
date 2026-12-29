import { runContract, type Contract, type Target } from './contract'

// RadioGroup, from the WAI-ARIA APG radio group pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/radio/) and UI SDK's Radio page
// (node_modules/@ui-sdk/solid/docs/components/radio.md, "Accessibility",
// "Keyboard" and "Tested Behavior").

const apg = 'APG radio group'
const docs = 'UI SDK radio.md'

const email: Target = { role: 'radio', name: 'Email' }
const sms: Target = { role: 'radio', name: 'Text message' }
const call: Target = { role: 'radio', name: 'Phone call' }
const free: Target = { role: 'radio', name: 'Free' }
const team: Target = { role: 'radio', name: 'Team' }
const enterprise: Target = { role: 'radio', name: 'Enterprise' }
const monthly: Target = { role: 'radio', name: 'Monthly' }
const yearly: Target = { role: 'radio', name: 'Yearly' }
const express: Target = { role: 'radio', name: 'Express' }
const standard: Target = { role: 'radio', name: 'Standard' }
const order: Target = { role: 'button', name: 'Order' }

export const radioContract: Contract = {
	component: 'RadioGroup',
	pattern: {
		name: 'radio-group',
		stories: [
			{
				story: 'fluid-radio--basic',
				root: '[data-slot="radio-group"]',
			},
			{
				story: 'fluid-radio--choice-card',
				root: '[data-slot="radio-group"][aria-label="Plan"]',
			},
		],
	},
	scenarios: [
		{
			name: 'a named radiogroup of radios; aria-checked marks the checked one',
			source: `${apg}: Roles, States and Properties`,
			story: 'fluid-radio--basic',
			steps: [
				{
					expect: {
						target: { role: 'radiogroup', name: 'Contact method' },
						ariaSnapshot:
							'- radiogroup "Contact method":\n  - radio "Email" [checked]\n  - radio "Text message"\n  - radio "Phone call"',
					},
				},
			],
		},
		{
			name: 'arrows move focus and check; they wrap at both ends',
			source: `${apg}: Keyboard Interaction`,
			story: 'fluid-radio--basic',
			steps: [
				{ focus: email },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: sms,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'ArrowDown' },
				{ expect: { target: call, focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: email,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'ArrowUp' },
				{ expect: { target: call, focused: true } },
			],
		},
		{
			name: 'right to left, the inline-end arrow moves to the next radio',
			source: `${apg}: Keyboard Interaction`,
			story: 'fluid-radio--basic',
			steps: [
				{ focus: email },
				{ press: 'InlineEnd' },
				{ expect: { target: sms, focused: true } },
			],
		},
		{
			name: 'arrow keys skip a disabled radio, which cannot be checked',
			source: `${docs}: Disabled`,
			story: 'fluid-radio--disabled',
			steps: [
				{ expect: { target: team, disabled: true } },
				{ focus: free },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: enterprise,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
		{
			name: 'read-only: arrows move focus, nothing changes the checked radio',
			source: `${docs}: Read-Only`,
			story: 'fluid-radio--read-only',
			steps: [
				{ focus: yearly },
				{ press: 'ArrowUp' },
				{ expect: { target: monthly, focused: true } },
				{ expect: { target: yearly, aria: { 'aria-checked': 'true' } } },
				{ press: 'Space' },
				{ expect: { target: monthly, aria: { 'aria-checked': 'false' } } },
			],
		},
		{
			name: 'a required group with nothing checked blocks the form and takes focus',
			source: `${docs}: Form, Validation`,
			story: 'fluid-radio--form',
			steps: [
				{ click: order },
				{ expect: { target: standard, focused: true } },
				{ expect: { target: express, aria: { 'aria-checked': 'false' } } },
			],
		},
	],
	directions: ['ltr', 'rtl'],
}

runContract(radioContract)
