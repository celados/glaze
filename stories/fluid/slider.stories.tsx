import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'
import { inputStory } from './input-story'
import { reviewStory } from './review-stage'
import {
	SliderCommit,
	SliderController,
	SliderField,
	SliderFieldset,
	SliderForm,
	SliderMinGap,
	SliderNativeProps,
	SliderRail,
	SliderReadOnly,
	SliderRtl,
	SliderValueList,
	SliderVertical,
} from './slider-cases'
import { SliderComposed } from './slider-composed'
import {
	SliderCompact,
	SliderDefault,
	SliderDefaultDisabled,
	SliderDefaultFormat,
	SliderDefaultScrubber,
	SliderDisabled,
	SliderFormat,
	SliderNonUniformSteps,
	SliderRange,
	SliderSteps,
	SliderValueDisplay,
} from './slider-docs'

// One story per section of FF's Slider docs page (reference cases
// `docs-slider[-<section>]`), on UI SDK's Slider. `Fixture` and `Features` are
// the `fluid-slider` scenarios of the fluid fixture
// (stories/previews/fluid-fixture*.tsx). The rest are UI SDK's documented
// Slider states with Glaze's look (stories/fluid/slider-cases.tsx).
const meta = { title: 'Fluid/Slider' } satisfies Meta

export default meta

export const Compact = reviewStory(() => <SliderCompact />, {
	case: 'docs-slider',
})
export const Range = reviewStory(() => <SliderRange />, {
	case: 'docs-slider-range',
})
export const Steps = reviewStory(() => <SliderSteps />, {
	case: 'docs-slider-steps',
})
export const NonUniformSteps = reviewStory(() => <SliderNonUniformSteps />, {
	case: 'docs-slider-non-uniform-steps',
	name: 'Non-uniform Steps',
})
export const ValueDisplay = reviewStory(() => <SliderValueDisplay />, {
	case: 'docs-slider-value-display',
})
export const Format = reviewStory(() => <SliderFormat />, {
	case: 'docs-slider-format',
})
export const Disabled = reviewStory(() => <SliderDisabled />, {
	case: 'docs-slider-disabled',
})
export const Default = reviewStory(() => <SliderDefault />, {
	case: 'docs-slider-default',
})
export const DefaultScrubber = reviewStory(() => <SliderDefaultScrubber />, {
	case: 'docs-slider-default-scrubber',
	name: 'Default — Scrubber',
})
export const DefaultFormat = reviewStory(() => <SliderDefaultFormat />, {
	case: 'docs-slider-default-format',
	name: 'Default — Format',
})
export const DefaultDisabled = reviewStory(() => <SliderDefaultDisabled />, {
	case: 'docs-slider-default-disabled',
	name: 'Default — Disabled',
})
export const Fixture = fluidStory('fluid-slider', 'default')
export const Features = fluidStory('fluid-slider', 'features')

/** `orientation="vertical"`, one value and a range. */
export const Vertical = reviewStory(() => <SliderVertical />, {
	case: 'slider-vertical',
})
/** Right to left. */
export const Rtl = reviewStory(() => <SliderRtl />, { case: 'slider-rtl' })
/** Glaze-only: `readOnly` keeps every key, press and drag from moving the thumb. */
export const ReadOnly = inputStory('slider', 'read-only', () => (
	<SliderReadOnly />
))
/** `name`, `form`, a range's `start/end` and Reset in a native form. */
export const Form = reviewStory(() => <SliderForm />, { case: 'slider-form' })
/** A disabling `<fieldset>`. */
export const Fieldset = reviewStory(() => <SliderFieldset />, {
	case: 'slider-fieldset',
})
/** `controller` from `createSliderController()`, outside the slider. */
export const Controller = reviewStory(() => <SliderController />, {
	case: 'slider-controller',
})
/** `onValueCommit` once per interaction. */
export const Commit = reviewStory(() => <SliderCommit />, {
	case: 'slider-commit',
})
/** Glaze-only: a range keeping two steps apart; `onValueCommit` per gesture. */
export const MinGap = inputStory('slider', 'min-gap', () => <SliderMinGap />)
/** A color rail: no fill, a gradient track, a colored knob. */
export const Rail = reviewStory(() => <SliderRail />, { case: 'slider-rail' })
/** Native attributes, handlers and `render` on the slider. */
export const NativeProps = reviewStory(() => <SliderNativeProps />, {
	case: 'slider-native-props',
})
/** UI SDK's `Field` and `FieldLabel` name and focus the thumb. */
export const Field = reviewStory(() => <SliderField />, {
	case: 'slider-field',
})
/** Any value list: a JSON list and value; the callbacks' exact values. */
export const ValueList = reviewStory(() => <SliderValueList />, {
	case: 'slider-value-list',
})
/**
 * Composed from the layers: a `pips` slider from `primitives/slider`,
 * `stylex/slider` and `motion/slider` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <SliderComposed />, {
	case: 'slider-composed',
	name: 'Composed from the layers',
})
