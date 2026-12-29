import type { Meta } from 'storybook-solidjs-vite'

import {
	LabelInput,
	LabelMuted,
	LabelNativeProps,
	LabelRadioGroup,
	LabelSlider,
	LabelSwitch,
	LabelWrapping,
} from './label-cases'
import { LabelComposed } from './label-composed'
import { reviewStory } from './review-stage'

// The Label on UI SDK with FF's control label
// (docs/ui-sdk-migration/components/label.md).
const meta = { title: 'Fluid/Label' } satisfies Meta

export default meta

/** A native input named through `for`. */
export const Input = reviewStory(() => <LabelInput />, { case: 'label-input' })

/** A radio group named by the label; a press focuses the checked radio. */
export const RadioGroupLabel = reviewStory(() => <LabelRadioGroup />, {
	case: 'label-radio-group',
	name: 'Radio group',
})

/** A disabled group: a press on its label moves no focus. */
export const Disabled = reviewStory(() => <LabelRadioGroup disabled />, {
	case: 'label-disabled',
})

/** A slider's thumb named by the label. */
export const SliderLabel = reviewStory(() => <LabelSlider />, {
	case: 'label-slider',
	name: 'Slider',
})

/** A switch beside its label. */
export const SwitchLabel = reviewStory(() => <LabelSwitch />, {
	case: 'label-switch',
	name: 'Switch',
})

/** The control wrapped by the label. */
export const Wrapping = reviewStory(() => <LabelWrapping />, {
	case: 'label-wrapping',
})

/** The muted ink of a field's label. */
export const Muted = reviewStory(() => <LabelMuted />, { case: 'label-muted' })

/** Native attributes, class and style. */
export const NativeProps = reviewStory(() => <LabelNativeProps />, {
	case: 'label-native-props',
})

/** From the public layers only, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(() => <LabelComposed />, {
	case: 'label-composed',
	name: 'Composed from the layers',
})
