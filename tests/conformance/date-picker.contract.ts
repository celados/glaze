import { runContract, type Contract, type Target } from './contract'

// Date Picker, from the WAI-ARIA APG date picker dialog example
// (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)
// and UI SDK's Date Picker page (node_modules/@ui-sdk/solid/docs/components/
// date-picker.md, "Accessibility", "Keyboard" and "Tested Behavior"). The
// grid's own keys are the Calendar's contract
// (tests/conformance/calendar.contract.ts). Motion rows sample frames at the
// 5× `tempo` global, so a frame count does not hang on the refresh rate.

const apg = 'APG date picker dialog'
const docs = 'UI SDK date-picker.md'

const story = (name: string) => `fluid-date-picker--${name}`
const cell = (name: string): Target => ({ role: 'gridcell', name })
const input: Target = { role: 'textbox', name: 'Due date' }
const trigger: Target = {
	role: 'button',
	name: 'Choose date, Wednesday, October 14, 2026',
}
const panel: Target = { role: 'dialog', name: 'Choose date' }
const oct14 = cell('Wednesday, October 14, 2026')
const slow = { tempo: '5' }
/** The floating pose's scale at rest hidden (src/styles/popup.stylex.ts). */
const hiddenScale = 0.96

export const datePickerContract: Contract = {
	component: 'DatePicker',
	popup: { content: '[data-slot="date-picker-content"]' },
	scenarios: [
		{
			name: 'the input is a labelled text box; the trigger names the date and opens a dialog',
			source: `${apg}: Date picker dialog: Roles; ${docs}: Accessibility`,
			story: story('default'),
			steps: [
				{ expect: { target: input, presence: 'visible' } },
				{
					expect: {
						target: trigger,
						aria: { 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'the trigger opens the calendar with focus on the selected day',
			source: `${apg}: Choose Date Button (Enter, Space); ${docs}: Keyboard`,
			story: story('default'),
			steps: [
				{ focus: trigger },
				{ press: 'Enter' },
				{ settle: true },
				{ expect: { target: panel, presence: 'visible' } },
				{ expect: { target: oct14, focused: true } },
				{ expect: { target: trigger, aria: { 'aria-expanded': 'true' } } },
			],
		},
		{
			name: 'Enter on a day picks it, closes and returns focus to the trigger',
			source: `${apg}: Date Grid (Enter); ${docs}: Keyboard`,
			story: story('default'),
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ press: 'ArrowRight' },
				{ press: 'Enter' },
				{ settle: true },
				{ expect: { target: panel, presence: 'unmounted' } },
				{
					expect: {
						target: {
							role: 'button',
							name: 'Choose date, Thursday, October 15, 2026',
						},
						focused: true,
					},
				},
			],
		},
		{
			name: 'Escape closes without a pick and returns focus to the trigger',
			source: `${apg}: Date picker dialog (Escape); ${docs}: Keyboard`,
			story: story('default'),
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ press: 'ArrowRight' },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: panel, presence: 'unmounted' } },
				{ expect: { target: trigger, focused: true } },
			],
		},
		{
			name: 'Escape: the exit plays fully before the panel leaves',
			source: `${docs}: DatePickerContent data-ending-style`,
			story: story('default'),
			globals: slow,
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ sample: true },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { motion: { exitPlayed: { minFrames: 4, hiddenScale } } } },
				{ expect: { target: trigger, focused: true } },
			],
		},
		{
			name: 'text that is not a date marks the input invalid on Enter',
			source: `${docs}: Typing a Date`,
			story: story('default'),
			steps: [
				{ focus: input },
				{ press: 'ControlOrMeta+A' },
				{ type: 'not a date' },
				{ press: 'Enter' },
				{ expect: { target: input, aria: { 'aria-invalid': 'true' } } },
			],
		},
		{
			name: 'disabled: the input and the trigger are disabled',
			source: `${docs}: Disabled and Read Only`,
			story: story('disabled'),
			steps: [
				{
					expect: {
						target: { role: 'textbox', name: 'Disabled' },
						disabled: true,
					},
				},
				{
					expect: {
						target: { role: 'button', name: 'Choose disabled date' },
						disabled: true,
					},
				},
			],
		},
	],
}

runContract(datePickerContract)
