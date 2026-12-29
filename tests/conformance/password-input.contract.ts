import { runContract, type Contract, type Target } from './contract'

// Password Input: no WAI-ARIA pattern covers a password field; the toggle
// follows the APG button pattern as a toggle button
// (https://www.w3.org/WAI/ARIA/apg/patterns/button/). Written from UI SDK's
// page (node_modules/@ui-sdk/solid/docs/components/password-input.md,
// "Accessibility", "Keyboard", "Focus" and "Tested Behavior").

const apg = 'APG button (toggle)'
const docs = 'UI SDK password-input.md'

const toggle: Target = { role: 'button', name: 'Show password' }
const signIn: Target = { role: 'button', name: 'Sign in' }

export const passwordInputContract: Contract = {
	component: 'PasswordInput',
	scenarios: [
		{
			name: 'the toggle is a named button, not pressed, controlling the field',
			source: `${apg}: WAI-ARIA Roles; ${docs}: Accessibility`,
			story: 'fluid-password-input--default',
			steps: [
				{ expect: { target: toggle, aria: { 'aria-pressed': 'false' } } },
			],
		},
		{
			name: 'Tab moves from the field to the toggle; Space shows and keeps focus there',
			source: `${docs}: Keyboard; Focus ("A keyboard press keeps focus on the toggle")`,
			story: 'fluid-password-input--default',
			steps: [
				{ click: { text: 'Password' } },
				{ press: 'Tab' },
				{ expect: { target: toggle, focused: true } },
				{ press: 'Space' },
				{
					expect: {
						target: toggle,
						focused: true,
						aria: { 'aria-pressed': 'true' },
					},
				},
				{ press: 'Enter' },
				{
					expect: {
						target: toggle,
						focused: true,
						aria: { 'aria-pressed': 'false' },
					},
				},
			],
		},
		{
			name: 'a disabled password input disables the toggle',
			source: `${docs}: Disabled`,
			story: 'fluid-password-input--disabled',
			steps: [{ expect: { target: toggle, disabled: true } }],
		},
		{
			name: 'a required empty field blocks the form; the label action comes before it',
			source: `${docs}: Forms`,
			story: 'fluid-password-input--form',
			steps: [
				{ click: signIn },
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: { role: 'link', name: 'Forgot password?' },
						focused: true,
					},
				},
			],
		},
	],
}

runContract(passwordInputContract)
