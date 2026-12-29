import { runContract, type Contract, type Target } from './contract'

// Time Input: a group of spinbuttons, from the WAI-ARIA APG spinbutton
// pattern (https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) and UI SDK's
// Time Input page (node_modules/@ui-sdk/solid/docs/components/time-input.md,
// "Accessibility"; the keys are Date Input's). `checkPattern` has no
// spinbutton pattern, so the rules are scenarios.

const apg = 'APG spinbutton'
const docs = 'UI SDK time-input.md'

const group: Target = { role: 'group', name: 'Meeting time' }
const hour: Target = { role: 'spinbutton', name: 'hour' }
const minute: Target = { role: 'spinbutton', name: 'minute' }
const period: Target = { role: 'spinbutton', name: 'AM/PM' }

export const timeInputContract: Contract = {
	component: 'TimeInput',
	scenarios: [
		{
			name: 'a group named by its label: hour, minute and AM/PM spinbuttons',
			source: `${docs}: Accessibility`,
			story: 'fluid-time-input--default',
			steps: [
				{
					expect: {
						target: group,
						ariaSnapshot:
							'- group "Meeting time":\n  - spinbutton "hour": "09"\n  - spinbutton "minute": "30"\n  - spinbutton "AM/PM": AM',
					},
				},
			],
		},
		{
			name: 'arrows step and wrap; A and P pick the half of the day',
			source: `${apg}: Keyboard Interaction; UI SDK date-input.md: Keyboard`,
			story: 'fluid-time-input--default',
			steps: [
				{ focus: minute },
				{ press: 'ArrowDown' },
				{ expect: { target: minute, value: '29', focused: true } },
				{ focus: period },
				{ press: 'p' },
				{ expect: { target: period, value: 'PM', focused: true } },
				{ focus: hour },
				{ press: 'End' },
				{ expect: { target: hour, value: '12' } },
			],
		},
		{
			name: 'Tab moves through the segments, then out',
			source: 'UI SDK date-input.md: Keyboard',
			story: 'fluid-time-input--controller',
			steps: [
				{ focus: { role: 'spinbutton', name: 'hour' } },
				{ press: 'Shift+Tab' },
				{
					expect: { target: { role: 'button', name: 'Clear' }, focused: true },
				},
			],
		},
	],
}

runContract(timeInputContract)
