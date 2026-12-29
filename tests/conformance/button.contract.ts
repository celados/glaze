import { runContract, type Contract, type Target } from './contract'

// Button, from the WAI-ARIA APG button pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/button/) and UI SDK's Button page
// (node_modules/@ui-sdk/solid/docs/components/button.md, "Accessibility" and
// "Tested Behavior").

const apg = 'APG button'
const docs = 'UI SDK button.md'

const trigger: Target = { role: 'button', name: 'Trigger' }
const disabled: Target = { role: 'button', name: 'Disabled' }
const focusableDisabled: Target = { role: 'button', name: 'Focusable disabled' }
const externalLoading: Target = { role: 'button', name: 'External loading' }
const toggleLoading: Target = { role: 'button', name: 'Toggle loading' }
const docsLink: Target = { role: 'link', name: 'Docs link' }
const subscribe: Target = { role: 'button', name: 'Subscribe' }
const reset: Target = { role: 'button', name: 'Reset' }
const who: Target = { role: 'textbox', name: 'Who' }
const presses: Target = { testId: 'press-receipt' }
const submitted: Target = { testId: 'submit-receipt' }

export const buttonContract: Contract = {
	component: 'Button',
	scenarios: [
		{
			name: 'clicking, Space, and Enter activate a focused button',
			source: `${apg}: Keyboard Interaction`,
			story: 'fluid-button--semantics',
			steps: [
				{ expect: { target: presses, ariaSnapshot: '- status: "0"' } },
				{ click: trigger },
				{ expect: { target: presses, ariaSnapshot: '- status: "1"' } },
				{ focus: trigger },
				{ press: 'Space' },
				{ expect: { target: presses, ariaSnapshot: '- status: "2"' } },
				{ press: 'Enter' },
				{ expect: { target: presses, ariaSnapshot: '- status: "3"' } },
			],
		},
		{
			name: 'a disabled button is natively disabled; focusableWhenDisabled keeps it reachable and unpressable',
			source: `${docs}: Disabled, Focusable When Disabled`,
			story: 'fluid-button--semantics',
			steps: [
				{ expect: { target: disabled, disabled: true } },
				{ focus: focusableDisabled },
				{
					expect: {
						target: focusableDisabled,
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Space' },
				{ press: 'Enter' },
				{ expect: { target: presses, ariaSnapshot: '- status: "0"' } },
			],
		},
		{
			name: 'external loading marks the button busy and aria-disabled, keeps it focusable, and blocks presses',
			source: `${docs}: Pending Buttons`,
			story: 'fluid-button--semantics',
			steps: [
				{ click: toggleLoading },
				{ focus: externalLoading },
				{
					expect: {
						target: externalLoading,
						focused: true,
						aria: { 'aria-busy': 'true', 'aria-disabled': 'true' },
					},
				},
				{ press: 'Space' },
				{ press: 'Enter' },
				{ expect: { target: presses, ariaSnapshot: '- status: "0"' } },
				{ click: toggleLoading },
				{ click: externalLoading },
				{ expect: { target: presses, ariaSnapshot: '- status: "1"' } },
			],
		},
		{
			name: 'a submit button submits its form and a reset button restores its default value',
			source: `${docs}: Forms`,
			story: 'fluid-button--semantics',
			steps: [
				{ click: who },
				{ type: 'Grace' },
				{ click: subscribe },
				{
					expect: {
						target: submitted,
						ariaSnapshot: '- status: AdaGrace',
					},
				},
				{ click: reset },
				{ expect: { target: who, value: 'Ada' } },
			],
		},
		{
			name: 'a button rendered as a link keeps link role and activation semantics',
			source: `${docs}: Links`,
			story: 'fluid-button--semantics',
			steps: [
				{ expect: { target: docsLink, presence: 'visible' } },
				{ click: docsLink },
				{ expect: { target: presses, ariaSnapshot: '- status: "1"' } },
			],
		},
	],
}

runContract(buttonContract)
