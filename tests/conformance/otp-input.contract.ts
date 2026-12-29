import { runContract, type Contract, type Target } from './contract'

// OTP Input: no WAI-ARIA pattern; UI SDK's page
// (node_modules/@ui-sdk/solid/docs/components/otp-input.md, "Accessibility",
// "Keyboard" and "Tested Behavior"): one native input named by its label,
// the slots hidden from assistive technology, the input's native keys.

const docs = 'UI SDK otp-input.md'

const code: Target = { role: 'textbox', name: 'Verification code' }

export const otpInputContract: Contract = {
	component: 'OTPInput',
	scenarios: [
		{
			name: 'one textbox named by its field label; the slots are hidden',
			source: `${docs}: Accessibility`,
			story: 'fluid-otp-input--default',
			steps: [
				{
					expect: {
						target: code,
						aria: { autocomplete: 'one-time-code', inputmode: 'numeric' },
					},
				},
			],
		},
		{
			name: 'typing fills, ArrowLeft goes back a slot and typing replaces it',
			source: `${docs}: Keyboard; Tested Behavior`,
			story: 'fluid-otp-input--default',
			steps: [
				{ focus: code },
				{ type: '1234' },
				{ press: 'ArrowLeft' },
				{ type: '9' },
				{ expect: { target: code, value: '1239', focused: true } },
				{ press: 'Backspace' },
				{ expect: { target: code, value: '123', focused: true } },
			],
		},
		{
			name: 'one tab stop: Tab leaves the code for the next control',
			source: `${docs}: Composition ("They do not create additional fields or tab stops")`,
			story: 'fluid-otp-input--form',
			steps: [
				{ focus: { role: 'textbox', name: 'Sign-in code' } },
				{ press: 'Tab' },
				{
					expect: { target: { role: 'button', name: 'Verify' }, focused: true },
				},
			],
		},
		{
			name: 'a disabled code cannot be focused',
			source: `${docs}: Disabled and Read-Only`,
			story: 'fluid-otp-input--disabled',
			steps: [
				{
					expect: {
						target: { role: 'textbox', name: 'Disabled code' },
						disabled: true,
					},
				},
			],
		},
	],
}

runContract(otpInputContract)
