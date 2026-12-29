import { runContract, type Contract } from './contract'

// Meter, from the WAI-ARIA `meter` role
// (https://www.w3.org/TR/wai-aria-1.2/#meter) and UI SDK's Meter page
// (node_modules/@ui-sdk/solid/docs/components/meter.md, "Accessibility" and
// "Tested Behavior"). The APG has a meter pattern but `checkPattern` has none
// to run: the scenarios assert the role's states. A meter takes no focus.

const aria = 'WAI-ARIA 1.2 meter'
const docs = 'UI SDK meter.md'

export const meterContract: Contract = {
	component: 'Meter',
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'role meter, named by its label, with its range and value',
			source: `${aria}: aria-valuemin, aria-valuemax, aria-valuenow; ${docs}: "A meter is named by its label and reads its value"`,
			story: 'fluid-meter--basic',
			steps: [
				{
					expect: {
						target: { role: 'meter', name: 'Storage used' },
						aria: {
							'aria-valuemin': '0',
							'aria-valuemax': '100',
							'aria-valuenow': '68',
							'aria-valuetext': '68%',
						},
					},
				},
			],
		},
		{
			name: 'a value above the maximum reads as the maximum',
			source: `${docs}: Tested Behavior, "A value above the maximum reads as the maximum and fills the track"`,
			story: 'fluid-meter--values',
			steps: [
				{
					expect: {
						target: { role: 'meter', name: 'Over' },
						aria: { 'aria-valuenow': '100' },
					},
				},
			],
		},
		{
			name: 'a unit format reads the value itself, a value label replaces it',
			source: `${docs}: Tested Behavior, "A unit format reads the value itself", "A value label replaces the formatted value for screen readers"`,
			story: 'fluid-meter--formats',
			steps: [
				{
					expect: {
						target: { role: 'meter', name: 'Disk' },
						aria: { 'aria-valuenow': '42', 'aria-valuemax': '64' },
					},
				},
				{
					expect: {
						target: { role: 'meter', name: 'Files' },
						aria: { 'aria-valuetext': '3 of 12 files' },
					},
				},
			],
		},
		{
			name: 'a new value updates the meter',
			source: `${docs}: Tested Behavior, "A new value updates the meter"`,
			story: 'fluid-meter--changing',
			steps: [
				{ click: { role: 'button', name: 'Charge' } },
				{
					expect: {
						target: { role: 'meter', name: 'Battery' },
						aria: { 'aria-valuenow': '90', 'aria-valuetext': '90%' },
					},
				},
			],
		},
		{
			name: 'aria-label names a meter without a visible label',
			source: `${docs}: Accessibility, "Name the component with MeterLabel or aria-label"`,
			story: 'fluid-meter--native-props',
			steps: [
				{
					expect: {
						target: { role: 'meter', name: 'Native quota' },
						aria: { 'aria-valuenow': '55' },
					},
				},
			],
		},
	],
}

runContract(meterContract)
