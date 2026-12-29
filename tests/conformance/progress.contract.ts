import { runContract, type Contract, type Target } from './contract'

// Progress, from the WAI-ARIA `progressbar` role
// (https://www.w3.org/TR/wai-aria-1.2/#progressbar) and UI SDK's Progress page
// (node_modules/@ui-sdk/solid/docs/components/progress.md, "Accessibility",
// "Indeterminate", "Value Label" and "Tested Behavior"). The APG has no
// progressbar pattern and `checkPattern` none to run: the scenarios assert the
// role's states. A progress bar is not interactive: it takes no focus.

const aria = 'WAI-ARIA 1.2 progressbar'
const docs = 'UI SDK progress.md'

const uploading: Target = { role: 'progressbar', name: 'Uploading' }
const preparing: Target = { role: 'progressbar', name: 'Preparing' }
// Two progress bars are named Syncing (the bar and the ring): by test id.
const syncing: Target = { testId: 'syncing-bar' }
const syncingRing: Target = { testId: 'syncing-ring' }
const setup: Target = {
	role: 'progressbar',
	name: 'Account setup, step 3 of 5',
}
const copying: Target = { role: 'progressbar', name: 'Copying files' }
const native: Target = { role: 'progressbar', name: 'Native upload' }

export const progressContract: Contract = {
	component: 'Progress',
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'role progressbar, named by its label, with its range and value',
			source: `${aria}: aria-valuemin, aria-valuemax, aria-valuenow; ${docs}: "A progress bar is named by its label and reads its value"`,
			story: 'fluid-progress--linear',
			steps: [
				{
					expect: {
						target: uploading,
						aria: {
							'aria-valuemin': '0',
							'aria-valuemax': '100',
							'aria-valuenow': '40',
							'aria-valuetext': '40%',
						},
					},
				},
			],
		},
		{
			name: 'an unknown amount has no value',
			source: `${aria}: "If the actual value of the progress bar is indeterminate, the author SHOULD omit the aria-valuenow attribute"; ${docs}: Indeterminate`,
			story: 'fluid-progress--indeterminate',
			steps: [
				{
					expect: {
						target: preparing,
						aria: { 'aria-valuenow': null, 'aria-valuetext': null },
					},
				},
			],
		},
		{
			name: 'a new value updates the bar, and the end reads as the maximum',
			source: `${docs}: Tested Behavior, "A new value updates the bar"`,
			story: 'fluid-progress--animated',
			steps: [
				{ click: { role: 'button', name: 'Advance' } },
				{
					expect: {
						target: syncing,
						aria: { 'aria-valuenow': '40', 'aria-valuetext': '40%' },
					},
				},
				{ click: { role: 'button', name: 'Finish' } },
				{
					expect: {
						target: syncing,
						aria: { 'aria-valuenow': '100', 'aria-valuetext': '100%' },
					},
				},
				{
					expect: {
						target: syncingRing,
						aria: { 'aria-valuenow': '100', 'aria-valuetext': '100%' },
					},
				},
			],
		},
		{
			name: 'a range that starts above 0 reads the value against min and max',
			source: `${docs}: Bounds, "A value of 3 between 1 and 5 fills half the track"`,
			story: 'fluid-progress--formats',
			steps: [
				{
					expect: {
						target: setup,
						aria: {
							'aria-valuemin': '1',
							'aria-valuemax': '5',
							'aria-valuenow': '3',
							'aria-valuetext': '50%',
						},
					},
				},
			],
		},
		{
			name: 'getValueLabel replaces the formatted value for screen readers',
			source: `${docs}: Value Label; Tested Behavior, "A value label replaces the formatted value for screen readers"`,
			story: 'fluid-progress--formats',
			steps: [
				{
					expect: {
						target: copying,
						aria: { 'aria-valuetext': '3 of 12 files, 25%' },
					},
				},
			],
		},
		{
			name: 'aria-label names a progress bar without a visible label',
			source: `${docs}: Accessibility, "Name the component with ProgressLabel or aria-label"`,
			story: 'fluid-progress--native-props',
			steps: [{ expect: { target: native, aria: { 'aria-valuenow': '40' } } }],
		},
		{
			name: 'a progress bar takes no focus: Tab passes over it between the buttons around it',
			source: `${aria}: a progressbar is not a widget role (no keyboard interaction)`,
			story: 'fluid-progress--resolve',
			steps: [
				{ focus: { role: 'button', name: 'Resolve' } },
				{ press: 'Tab' },
				{
					expect: {
						target: { role: 'button', name: 'Unknown' },
						focused: true,
					},
				},
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: { role: 'button', name: 'Resolve' },
						focused: true,
					},
				},
			],
		},
	],
}

runContract(progressContract)
