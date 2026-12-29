import type { Meta } from 'storybook-solidjs-vite'

import {
	DateInputController,
	DateInputDateTime,
	DateInputDefault,
	DateInputDisabled,
	DateInputEmpty,
	DateInputForm,
	DateInputInvalid,
	DateInputLocale,
	DateInputToned,
} from './date-input-cases'
import { DateInputComposed } from './date-input-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Date Input states with Glaze's look
// (stories/fluid/date-input-cases.tsx).
const meta = { title: 'Fluid/Date input' } satisfies Meta

export default meta

/** In a Field, with a description. */
export const Default = reviewStory(() => <DateInputDefault />, {
	case: 'date-input-default',
})
/** Every segment empty. */
export const Empty = reviewStory(() => <DateInputEmpty />, {
	case: 'date-input-empty',
})
/** A date and a time. */
export const DateTime = reviewStory(() => <DateInputDateTime />, {
	case: 'date-input-date-time',
})
/** German order and separators. */
export const Locale = reviewStory(() => <DateInputLocale />, {
	case: 'date-input-locale',
})
/** After `max`, unavailable, and an invalid Field. */
export const Invalid = reviewStory(() => <DateInputInvalid />, {
	case: 'date-input-invalid',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <DateInputDisabled />, {
	case: 'date-input-disabled',
})
/** `name`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <DateInputForm />, {
	case: 'date-input-form',
})
/** `controller` from `createDateInputController()`. */
export const Controller = reviewStory(() => <DateInputController />, {
	case: 'date-input-controller',
})
/** The success tick, and right to left. */
export const Toned = reviewStory(() => <DateInputToned />, {
	case: 'date-input-toned',
})
/**
 * Composed from the layers: a date input from `primitives/date-input`,
 * `primitives/control-frame` and `stylex/date-input` only, beside the pre-bound
 * one.
 */
export const ComposedFromTheLayers = reviewStory(() => <DateInputComposed />, {
	case: 'date-input-composed',
	name: 'Composed from the layers',
})
