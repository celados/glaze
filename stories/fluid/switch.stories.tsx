import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'
import {
	SwitchBare,
	SwitchController,
	SwitchDynamicStyles,
	SwitchForm,
	SwitchNativeProps,
	SwitchOutsideLabels,
	SwitchReadOnly,
	SwitchRtl,
	SwitchSaving,
} from './switch-cases'
import { SwitchComposed } from './switch-composed'
import { SwitchDisabledExample, SwitchDocsExample } from './switch-docs'

// One story per example section of FF's Switch docs page (reference cases
// `docs-switch[-<section>]`); the page has no playground. `Fixture` is the
// `fluid-switch` scenario of the fluid fixture (stories/previews/fluid-fixture*.tsx).
// The rest are UI SDK's documented Switch states with Glaze's look
// (stories/fluid/switch-cases.tsx).
const meta = { title: 'Fluid/Switch' } satisfies Meta

export default meta

export const Basic = reviewStory(() => <SwitchDocsExample />, {
	case: 'docs-switch',
})
export const Disabled = reviewStory(() => <SwitchDisabledExample />, {
	case: 'docs-switch-disabled',
})

export const Fixture = fluidStory('fluid-switch', 'default')
/** No `label`: a bare track named by `aria-label`. */
export const Bare = reviewStory(() => <SwitchBare />, { case: 'switch-bare' })
/** `readOnly`: focusable and submitted, never changed. */
export const ReadOnly = reviewStory(() => <SwitchReadOnly />, {
	case: 'switch-read-only',
})
/** `name`, `value`, `required` and Reset in a native form. */
export const Form = reviewStory(() => <SwitchForm />, { case: 'switch-form' })
/** A `<label for>` outside the switch, and a disabling `<fieldset>`. */
export const OutsideLabels = reviewStory(() => <SwitchOutsideLabels />, {
	case: 'switch-outside-labels',
})
/** `controller` from `createSwitchController()`, outside the switch. */
export const Controller = reviewStory(() => <SwitchController />, {
	case: 'switch-controller',
})
/** `details.cancel()` while a save runs, committed by the controller. */
export const Saving = reviewStory(() => <SwitchSaving />, {
	case: 'switch-saving',
})
/** Right to left. */
export const Rtl = reviewStory(() => <SwitchRtl />, { case: 'switch-rtl' })
/** Native attributes, handlers and `render` on the switch. */
export const NativeProps = reviewStory(() => <SwitchNativeProps />, {
	case: 'switch-native-props',
})
/** A dynamic StyleX `styles` value beside the app's `style`. */
export const DynamicStyles = reviewStory(() => <SwitchDynamicStyles />, {
	case: 'switch-dynamic-styles',
})
/**
 * Composed from the layers: a labeled switch from `primitives/switch`,
 * `stylex/switch` and `motion/switch` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <SwitchComposed />, {
	case: 'switch-composed',
	name: 'Composed from the layers',
})
