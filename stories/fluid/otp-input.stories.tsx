import type { Meta } from 'storybook-solidjs-vite'

import {
	OTPInputAlphanumeric,
	OTPInputUnevenGroups,
	OTPInputController,
	OTPInputDefault,
	OTPInputDisabled,
	OTPInputFilled,
	OTPInputForm,
	OTPInputInvalid,
} from './otp-input-cases'
import { OTPInputComposed } from './otp-input-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented OTP Input states with Glaze's look
// (stories/fluid/otp-input-cases.tsx). The old pin input.
const meta = { title: 'Fluid/OTP input' } satisfies Meta

export default meta

/** Six digits in two groups, in a Field. */
export const Default = reviewStory(() => <OTPInputDefault />, {
	case: 'otp-input-default',
})
/** Four digits, filled. */
export const Filled = reviewStory(() => <OTPInputFilled />, {
	case: 'otp-input-filled',
})
/** Letters and digits. */
/** Groups that do not add up to `maxLength`. */
export const UnevenGroups = reviewStory(() => <OTPInputUnevenGroups />, {
	case: 'otp-input-uneven-groups',
})
export const Alphanumeric = reviewStory(() => <OTPInputAlphanumeric />, {
	case: 'otp-input-alphanumeric',
})
/** Invalid, with the field's error. */
export const Invalid = reviewStory(() => <OTPInputInvalid />, {
	case: 'otp-input-invalid',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <OTPInputDisabled />, {
	case: 'otp-input-disabled',
})
/** `name`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <OTPInputForm />, {
	case: 'otp-input-form',
})
/** `controller` from `createOTPInputController()`. */
export const Controller = reviewStory(() => <OTPInputController />, {
	case: 'otp-input-controller',
})
/**
 * Composed from the layers: an OTP input from `primitives/otp-input` and
 * `stylex/otp-input` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <OTPInputComposed />, {
	case: 'otp-input-composed',
	name: 'Composed from the layers',
})
