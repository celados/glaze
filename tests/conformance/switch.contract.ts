import { runContract, type Contract, type Target } from './contract'

// Switch, from the WAI-ARIA APG switch pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/switch/) and UI SDK's Switch page
// (node_modules/@ui-sdk/solid/docs/components/switch.md, "Accessibility" and
// "Tested Behavior"). Where the two differ, UI SDK's documented choice is the
// contract: Enter submits the form and never toggles (the APG makes Enter
// optional).

const apg = 'APG switch'
const docs = 'UI SDK switch.md'

const wifi: Target = { role: 'switch', name: 'Wi-Fi' }
const bluetooth: Target = { role: 'switch', name: 'Bluetooth' }
const bare: Target = { role: 'switch', name: 'Bluetooth' }
const hotspot: Target = { role: 'switch', name: 'Hotspot' }
const location: Target = { role: 'switch', name: 'Location' }
const encrypt: Target = { role: 'switch', name: 'Encrypt backups' }
const updates: Target = { role: 'switch', name: 'Product updates' }
const policy: Target = { role: 'switch', name: 'Accept the policy' }

const fixture = 'fluid-switch--fixture'

export const switchContract: Contract = {
	component: 'Switch',
	pattern: {
		name: 'switch',
		stories: [
			{ story: fixture, root: '[data-slot="switch"]' },
			{ story: 'fluid-switch--bare', root: '[data-slot="switch"]' },
			{
				story: 'fluid-switch--read-only',
				root: '[data-slot="switch"]',
				// checkPattern honors aria-readonly since UI SDK 0.1.0-beta.7
				// (vercel-labs/ui#515).
			},
		],
	},
	scenarios: [
		{
			name: 'role switch, named by its label, aria-checked follows the state',
			source: `${apg}: Roles, States and Properties`,
			story: fixture,
			steps: [
				{ expect: { target: wifi, aria: { 'aria-checked': 'false' } } },
				{ expect: { target: bluetooth, aria: { 'aria-checked': 'true' } } },
			],
		},
		{
			name: 'Tab and Shift+Tab move between switches, Space turns one on and off',
			source: `${apg}: Keyboard Interaction`,
			story: fixture,
			steps: [
				{ focus: wifi },
				{ press: 'Tab' },
				{ expect: { target: bluetooth, focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: wifi, focused: true } },
				{ press: 'Space' },
				{
					expect: {
						target: wifi,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'Space' },
				{
					expect: {
						target: wifi,
						focused: true,
						aria: { 'aria-checked': 'false' },
					},
				},
			],
		},
		{
			name: 'Enter never toggles',
			source: `${docs}: Keyboard`,
			story: fixture,
			steps: [
				{ focus: wifi },
				{ press: 'Enter' },
				{
					expect: {
						target: wifi,
						focused: true,
						aria: { 'aria-checked': 'false' },
					},
				},
			],
		},
		{
			name: 'Enter submits the form; a required switch that is off blocks it and takes focus',
			source: `${docs}: Keyboard, Validation, Enhancements`,
			story: 'fluid-switch--form',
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
			name: 'clicking the switch or its label toggles it',
			source: `${docs}: Tested Behavior`,
			story: fixture,
			steps: [
				{ click: wifi },
				{ expect: { target: wifi, aria: { 'aria-checked': 'true' } } },
				{ click: { text: 'Wi-Fi' } },
				{ expect: { target: wifi, aria: { 'aria-checked': 'false' } } },
			],
		},
		{
			name: 'a disabled switch cannot take focus, Tab skips it, and it never changes',
			source: `${docs}: Disabled`,
			story: 'fluid-switch--bare',
			steps: [
				{
					expect: {
						target: hotspot,
						disabled: true,
						aria: { 'aria-checked': 'false' },
					},
				},
				{ focus: hotspot },
				{ expect: { target: hotspot, focused: false } },
				{ focus: bare },
				{ press: 'Tab' },
				{ expect: { target: location, focused: true } },
			],
		},
		{
			name: 'a read-only switch is focusable, reports it, and Space leaves it',
			source: `${docs}: Read-Only`,
			story: 'fluid-switch--read-only',
			steps: [
				{ focus: encrypt },
				{
					expect: {
						target: encrypt,
						focused: true,
						aria: { 'aria-readonly': 'true', 'aria-checked': 'true' },
					},
				},
				{ press: 'Space' },
				{
					expect: {
						target: encrypt,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
				{ click: { text: 'Encrypt backups' } },
				{ expect: { target: encrypt, aria: { 'aria-checked': 'true' } } },
			],
		},
	],
}

runContract(switchContract)
