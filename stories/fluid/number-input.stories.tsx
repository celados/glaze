import type { Meta } from 'storybook-solidjs-vite'

import {
	NumberInputChannels,
	NumberInputController,
	NumberInputCurrency,
	NumberInputDefault,
	NumberInputDisabled,
	NumberInputForm,
	NumberInputInvalid,
	NumberInputLocale,
	NumberInputPlain,
	NumberInputSuffix,
	NumberInputToned,
} from './number-input-cases'
import { NumberInputComposed } from './number-input-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Number Input states with Glaze's look
// (stories/fluid/number-input-cases.tsx).
const meta = { title: 'Fluid/Number input' } satisfies Meta

export default meta

/** In a Field: the label scrubs, the box holds the step buttons. */
export const Default = reviewStory(() => <NumberInputDefault />, {
	case: 'number-input-default',
})
/** The input alone in the box. */
export const Plain = reviewStory(() => <NumberInputPlain />, {
	case: 'number-input-plain',
})
/** Muted `suffix` text inside the box (non-Intl units). */
export const Suffix = reviewStory(() => <NumberInputSuffix />, {
	case: 'number-input-suffix',
})
/** A currency `format`. */
export const Currency = reviewStory(() => <NumberInputCurrency />, {
	case: 'number-input-currency',
})
/** `locale="de-DE"`. */
export const Locale = reviewStory(() => <NumberInputLocale />, {
	case: 'number-input-locale',
})
/** Scrub handles inside the boxes (X, Y, W, H). */
export const Channels = reviewStory(() => <NumberInputChannels />, {
	case: 'number-input-channels',
})
/** Invalid, with the field's error. */
export const Invalid = reviewStory(() => <NumberInputInvalid />, {
	case: 'number-input-invalid',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <NumberInputDisabled />, {
	case: 'number-input-disabled',
})
/** `name`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <NumberInputForm />, {
	case: 'number-input-form',
})
/** `controller` from `createNumberInputController()`. */
export const Controller = reviewStory(() => <NumberInputController />, {
	case: 'number-input-controller',
})
/** The success tick, and right to left. */
export const Toned = reviewStory(() => <NumberInputToned />, {
	case: 'number-input-toned',
})
/**
 * Composed from the layers: a number input from `primitives/number-input`,
 * `primitives/control-frame` and `stylex/number-input` only, beside the
 * pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <NumberInputComposed />,
	{ case: 'number-input-composed', name: 'Composed from the layers' },
)
