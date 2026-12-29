import * as stylex from '@stylexjs/stylex'

// Password Input on UI SDK's PasswordInput
// (docs/ui-sdk-migration/dom-contract.md#password-input). The box is the
// shared control frame (src/styles/control-frame.stylex.ts) rendered as UI
// SDK's root, and the toggle wears the frame's action look. What is the
// password input's own: the browser's built-in reveal button is hidden, so
// the toggle is the one way to show the password.

export const passwordInputStyles = stylex.create({
	control: {
		'::-ms-reveal': { display: 'none' },
		'::-ms-clear': { display: 'none' },
	},
})
