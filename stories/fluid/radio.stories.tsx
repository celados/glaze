import type { Meta } from 'storybook-solidjs-vite'

import {
	RadioBasic,
	RadioChoiceCard,
	RadioController,
	RadioDisabled,
	RadioForm,
	RadioReadOnly,
	RadioToned,
} from './radio-cases'
import { RadioComposed } from './radio-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented RadioGroup states with Glaze's look
// (stories/fluid/radio-cases.tsx).
const meta = { title: 'Fluid/Radio' } satisfies Meta

export default meta

/** A named group with a default value, the value mirrored. */
export const Basic = reviewStory(() => <RadioBasic />, { case: 'radio-basic' })
/** A disabled radio, and a disabled group. */
export const Disabled = reviewStory(() => <RadioDisabled />, {
	case: 'radio-disabled',
})
/** `readOnly`: focusable, submitted, never changed. */
export const ReadOnly = reviewStory(() => <RadioReadOnly />, {
	case: 'radio-read-only',
})
/** `name`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <RadioForm />, { case: 'radio-form' })
/** `controller` from `createRadioGroupController()`. */
export const Controller = reviewStory(() => <RadioController />, {
	case: 'radio-controller',
})
/** The dot per accent. */
export const Toned = reviewStory(() => <RadioToned />, { case: 'radio-toned' })
/**
 * Choice-card rows (`variant="card"`): title, description, inline badge and
 * trailing keycap/tick or radio circle.
 */
export const ChoiceCard = reviewStory(() => <RadioChoiceCard />, {
	case: 'radio-choice-card',
})
/**
 * Composed from the layers: a radio group from `primitives/radio`,
 * `stylex/radio` and `motion/group` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <RadioComposed />, {
	case: 'radio-composed',
	name: 'Composed from the layers',
})
