import type { Meta } from 'storybook-solidjs-vite'

import {
	RatingController,
	RatingDefault,
	RatingDisabled,
	RatingForm,
	RatingHalf,
	RatingReadOnly,
	RatingTen,
	RatingToned,
} from './rating-cases'
import { RatingComposed } from './rating-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Rating states with Glaze's look
// (stories/fluid/rating-cases.tsx).
const meta = { title: 'Fluid/Rating' } satisfies Meta

export default meta

/** Whole stars with a default score. */
export const Default = reviewStory(() => <RatingDefault />, {
	case: 'rating-default',
})
/** Half stars (`step={0.5}`). */
export const Half = reviewStory(() => <RatingHalf />, { case: 'rating-half' })
/** Read-only: an average as one image. */
export const ReadOnly = reviewStory(() => <RatingReadOnly />, {
	case: 'rating-read-only',
})
/** Disabled. */
export const Disabled = reviewStory(() => <RatingDisabled />, {
	case: 'rating-disabled',
})
/** Ten stars with named scores. */
export const Ten = reviewStory(() => <RatingTen />, { case: 'rating-ten' })
/** `name`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <RatingForm />, { case: 'rating-form' })
/** `controller` from `createRatingController()`. */
export const Controller = reviewStory(() => <RatingController />, {
	case: 'rating-controller',
})
/** Gold, and right to left. */
export const Toned = reviewStory(() => <RatingToned />, {
	case: 'rating-toned',
})
/**
 * Composed from the layers: a rating from `primitives/rating` and
 * `stylex/rating` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <RatingComposed />, {
	case: 'rating-composed',
	name: 'Composed from the layers',
})
