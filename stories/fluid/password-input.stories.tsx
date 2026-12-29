import type { Meta } from 'storybook-solidjs-vite'

import {
	PasswordInputController,
	PasswordInputDefault,
	PasswordInputDisabled,
	PasswordInputForm,
	PasswordInputHiddenLabel,
	PasswordInputInvalid,
	PasswordInputVisible,
} from './password-input-cases'
import { PasswordInputComposed } from './password-input-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Password Input states with Glaze's look
// (stories/fluid/password-input-cases.tsx).
const meta = { title: 'Fluid/Password input' } satisfies Meta

export default meta

/** In a Field, with a description. */
export const Default = reviewStory(() => <PasswordInputDefault />, {
	case: 'password-input-default',
})
/** Shown at first, a new password. */
export const Visible = reviewStory(() => <PasswordInputVisible />, {
	case: 'password-input-visible',
})
/** Invalid, with the field's error. */
export const Invalid = reviewStory(() => <PasswordInputInvalid />, {
	case: 'password-input-invalid',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <PasswordInputDisabled />, {
	case: 'password-input-disabled',
})
/** A sign-in form with a "Forgot password?" label action. */
export const Form = reviewStory(() => <PasswordInputForm />, {
	case: 'password-input-form',
})
/** A hidden label whose action still shows. */
export const HiddenLabel = reviewStory(() => <PasswordInputHiddenLabel />, {
	case: 'password-input-hidden-label',
})
/** `controller` from `createPasswordInputController()`. */
export const Controller = reviewStory(() => <PasswordInputController />, {
	case: 'password-input-controller',
})
/**
 * Composed from the layers: a password input from `primitives/password-input`,
 * `primitives/control-frame` and `stylex/password-input` only, beside the
 * pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <PasswordInputComposed />,
	{ case: 'password-input-composed', name: 'Composed from the layers' },
)
