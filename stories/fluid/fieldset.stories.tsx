import type { Meta } from 'storybook-solidjs-vite'

import {
	FieldsetDefault,
	FieldsetDisabled,
	FieldsetNested,
} from './fieldset-cases'
import { FieldsetComposed } from './fieldset-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Field Set states with Glaze's look
// (stories/fluid/fieldset-cases.tsx).
const meta = { title: 'Fluid/Fieldset' } satisfies Meta

export default meta

/** An address set with its legend and description. */
export const Default = reviewStory(() => <FieldsetDefault />, {
	case: 'fieldset-default',
})
/** Disabled from outside. */
export const Disabled = reviewStory(() => <FieldsetDisabled />, {
	case: 'fieldset-disabled',
})
/** A set inside a group, its legend naming a checkbox group. */
export const Nested = reviewStory(() => <FieldsetNested />, {
	case: 'fieldset-nested',
})
/**
 * Composed from the layers: a set from `primitives/fieldset` and
 * `stylex/fieldset` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <FieldsetComposed />, {
	case: 'fieldset-composed',
	name: 'Composed from the layers',
})
