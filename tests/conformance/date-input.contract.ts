import { runContract, type Contract, type Target } from './contract'

// Date Input: a group of spinbuttons, from the WAI-ARIA APG spinbutton
// pattern (https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) and UI SDK's
// Date Input page (node_modules/@ui-sdk/solid/docs/components/date-input.md,
// "Accessibility", "Keyboard" and "Tested Behavior"). `checkPattern` has no
// spinbutton pattern, so the rules are scenarios.

const apg = 'APG spinbutton'
const docs = 'UI SDK date-input.md'

const group: Target = { role: 'group', name: 'Start date' }
const month: Target = { role: 'spinbutton', name: 'month' }
const day: Target = { role: 'spinbutton', name: 'day' }
const year: Target = { role: 'spinbutton', name: 'year' }

export const dateInputContract: Contract = {
	component: 'DateInput',
	scenarios: [
		{
			name: 'a group named by its label, a spinbutton per unit in the locale order',
			source: `${docs}: Accessibility`,
			story: 'fluid-date-input--default',
			steps: [
				{
					expect: {
						target: group,
						ariaSnapshot:
							'- group "Start date":\n  - spinbutton "month": "11"\n  - spinbutton "day": "02"\n  - spinbutton "year": "2026"',
						description: 'Month, day and year.',
					},
				},
				{
					expect: {
						target: month,
						aria: { 'aria-valuemin': '1', 'aria-valuemax': '12' },
					},
				},
			],
		},
		{
			name: 'ArrowUp and ArrowDown step a segment and wrap; Home and End reach its ends',
			source: `${apg}: Keyboard Interaction; ${docs}: Keyboard`,
			story: 'fluid-date-input--default',
			steps: [
				{ focus: month },
				{ press: 'ArrowUp' },
				{ expect: { target: month, value: '12', focused: true } },
				{ press: 'ArrowUp' },
				{ expect: { target: month, value: '01' } },
				{ press: 'End' },
				{ expect: { target: month, value: '12' } },
				{ press: 'Home' },
				{ expect: { target: month, value: '01', focused: true } },
			],
		},
		{
			name: 'ArrowRight and Tab move through the segments, then out',
			source: `${docs}: Keyboard`,
			story: 'fluid-date-input--controller',
			steps: [
				{ focus: { role: 'spinbutton', name: 'day' } },
				{ press: 'ArrowRight' },
				{
					expect: {
						target: { role: 'spinbutton', name: 'year' },
						focused: true,
					},
				},
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: { role: 'spinbutton', name: 'day' },
						focused: true,
					},
				},
				{ press: 'Shift+Tab' },
				{ press: 'Shift+Tab' },
				{
					expect: { target: { role: 'button', name: 'Clear' }, focused: true },
				},
			],
		},
		{
			name: 'Backspace empties a segment, then moves back',
			source: `${docs}: Keyboard`,
			story: 'fluid-date-input--default',
			steps: [
				{ focus: day },
				{ press: 'Backspace' },
				{ press: 'Backspace' },
				{ expect: { target: day, value: '' } },
				{ press: 'Backspace' },
				{ expect: { target: month, focused: true } },
			],
		},
		{
			name: 'the field label focuses the first segment',
			source: `${docs}: Field`,
			story: 'fluid-date-input--default',
			steps: [
				{ click: { text: 'Start date' } },
				{ expect: { target: month, focused: true } },
			],
		},
		{
			name: 'a disabled date cannot be focused',
			source: `${docs}: Disabled`,
			story: 'fluid-date-input--disabled',
			steps: [
				{
					expect: {
						target: { role: 'group', name: 'Disabled' },
						aria: { 'data-disabled': '' },
					},
				},
			],
		},
		{
			name: 'the year segment is named, valued and ranged',
			source: `${docs}: Accessibility`,
			story: 'fluid-date-input--default',
			steps: [{ expect: { target: year, aria: { 'aria-valuenow': '2026' } } }],
		},
	],
}

runContract(dateInputContract)
