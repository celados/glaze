import type { Meta } from 'storybook-solidjs-vite'

import {
	DatePickerBounds,
	DatePickerCompact,
	DatePickerController,
	DatePickerDefault,
	DatePickerDisabled,
	DatePickerEmpty,
	DatePickerForm,
	DatePickerInvalid,
	DatePickerLocale,
	DatePickerOpen,
	DatePickerPresets,
	DatePickerRange,
} from './date-picker-cases'
import { DatePickerComposed } from './date-picker-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Date Picker states with Glaze's look
// (stories/fluid/date-picker-cases.tsx).
const meta = { title: 'Fluid/Date Picker' } satisfies Meta

export default meta

/** One date in a Field, clearable. */
export const Default = reviewStory(() => <DatePickerDefault />, {
	case: 'date-picker-default',
})
/** Empty: the placeholder. */
export const Empty = reviewStory(() => <DatePickerEmpty />, {
	case: 'date-picker-empty',
})
/** Open: the calendar panel. */
export const Open = reviewStory(() => <DatePickerOpen />, {
	case: 'date-picker-open',
})
/** A range over two months. */
export const Range = reviewStory(() => <DatePickerRange />, {
	case: 'date-picker-range',
})
/** Presets under the calendar. */
export const Presets = reviewStory(() => <DatePickerPresets />, {
	case: 'date-picker-presets',
})
/** `min`, `max` and unavailable weekends. */
export const Bounds = reviewStory(() => <DatePickerBounds />, {
	case: 'date-picker-bounds',
})
/** An invalid field. */
export const Invalid = reviewStory(() => <DatePickerInvalid />, {
	case: 'date-picker-invalid',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <DatePickerDisabled />, {
	case: 'date-picker-disabled',
})
/** In a form. */
export const Form = reviewStory(() => <DatePickerForm />, {
	case: 'date-picker-form',
})
/** `controller` from `createDatePickerController()`. */
export const Controller = reviewStory(() => <DatePickerController />, {
	case: 'date-picker-controller',
})
/** German, and right to left. */
export const Locale = reviewStory(() => <DatePickerLocale />, {
	case: 'date-picker-locale',
})
/** Compact beside the default size. */
export const Compact = reviewStory(() => <DatePickerCompact />, {
	case: 'date-picker-compact',
})
/**
 * Composed from the layers: a date picker from `primitives/date-picker`,
 * `primitives/control-frame` and `stylex/date-picker` only, beside the
 * pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <DatePickerComposed />, {
	case: 'date-picker-composed',
	name: 'Composed from the layers',
})
