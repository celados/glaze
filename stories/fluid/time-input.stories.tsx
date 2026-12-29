import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	TimeInputClock,
	TimeInputController,
	TimeInputDefault,
	TimeInputDisabled,
	TimeInputForm,
	TimeInputInvalid,
} from './time-input-cases'
import { TimeInputComposed } from './time-input-composed'

// UI SDK's documented Time Input states with Glaze's look
// (stories/fluid/time-input-cases.tsx).
const meta = { title: 'Fluid/Time input' } satisfies Meta

export default meta

/** In a Field, on a 12-hour clock. */
export const Default = reviewStory(() => <TimeInputDefault />, {
	case: 'time-input-default',
})
/** 12-hour, 24-hour and with seconds. */
export const Clock = reviewStory(() => <TimeInputClock />, {
	case: 'time-input-clock',
})
/** Outside `min` and `max`. */
export const Invalid = reviewStory(() => <TimeInputInvalid />, {
	case: 'time-input-invalid',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <TimeInputDisabled />, {
	case: 'time-input-disabled',
})
/** `name`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <TimeInputForm />, {
	case: 'time-input-form',
})
/** `controller` from `createTimeInputController()`. */
export const Controller = reviewStory(() => <TimeInputController />, {
	case: 'time-input-controller',
})
/**
 * Composed from the layers: a time input from `primitives/time-input`,
 * `primitives/control-frame` and `stylex/time-input` only, beside the pre-bound
 * one.
 */
export const ComposedFromTheLayers = reviewStory(() => <TimeInputComposed />, {
	case: 'time-input-composed',
	name: 'Composed from the layers',
})
