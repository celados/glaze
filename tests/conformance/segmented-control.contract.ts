import { runContract, type Contract, type Target } from './contract'

// SegmentedControl, from the WAI-ARIA APG radio group pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/radio/), which UI SDK's
// SegmentedControl follows, and its page
// (node_modules/@ui-sdk/solid/docs/components/segmented-control.md,
// "Accessibility", "Keyboard" and "Tested Behavior").

const apg = 'APG radio group'
const docs = 'UI SDK segmented-control.md'

const day: Target = { role: 'radio', name: 'Day' }
const week: Target = { role: 'radio', name: 'Week' }
const month: Target = { role: 'radio', name: 'Month' }
const free: Target = { role: 'radio', name: 'Free' }
const business: Target = { role: 'radio', name: 'Business' }

export const segmentedControlContract: Contract = {
	component: 'SegmentedControl',
	pattern: {
		name: 'radio-group',
		stories: [
			{
				story: 'fluid-segmented-control--default',
				root: '[data-slot="segmented-control"]',
			},
		],
	},
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'a named radiogroup of radios; the pill is out of the tree',
			source: `${docs}: Accessibility`,
			story: 'fluid-segmented-control--default',
			steps: [
				{
					expect: {
						target: { role: 'radiogroup', name: 'Range' },
						ariaSnapshot:
							'- radiogroup "Range":\n  - radio "Day"\n  - radio "Week" [checked]\n  - radio "Month"',
					},
				},
			],
		},
		{
			name: 'arrows move to the next item and check it; they wrap',
			source: `${apg}: Keyboard Interaction; ${docs}: Keyboard`,
			story: 'fluid-segmented-control--default',
			steps: [
				{ focus: week },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: month,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'ArrowDown' },
				{ expect: { target: day, focused: true } },
				{ press: 'ArrowUp' },
				{ expect: { target: month, focused: true } },
			],
		},
		{
			name: 'arrows skip a disabled item',
			source: `${docs}: Disabled`,
			story: 'fluid-segmented-control--disabled',
			steps: [
				{ focus: free },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: business,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
	],
}

runContract(segmentedControlContract)
