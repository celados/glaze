import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	SegmentedControlController,
	SegmentedControlDefault,
	SegmentedControlDisabled,
	SegmentedControlForm,
	SegmentedControlIcons,
	SegmentedControlNarrow,
	SegmentedControlVertical,
} from './segmented-control-cases'
import { SegmentedControlComposed } from './segmented-control-composed'

// UI SDK's documented SegmentedControl states with Glaze's look
// (stories/fluid/segmented-control-cases.tsx).
const meta = { title: 'Fluid/Segmented control' } satisfies Meta

export default meta

/** Three options with a default. */
export const Default = reviewStory(() => <SegmentedControlDefault />, {
	case: 'segmented-control-default',
})
/** Glyphs beside the labels. */
export const Icons = reviewStory(() => <SegmentedControlIcons />, {
	case: 'segmented-control-icons',
})
/** A disabled item, and a disabled control. */
export const Disabled = reviewStory(() => <SegmentedControlDisabled />, {
	case: 'segmented-control-disabled',
})
/** `orientation="vertical"`. */
export const Vertical = reviewStory(() => <SegmentedControlVertical />, {
	case: 'segmented-control-vertical',
})
/** `name` and Reset in a native form. */
export const Form = reviewStory(() => <SegmentedControlForm />, {
	case: 'segmented-control-form',
})
/** `controller` from `createSegmentedControlController()`. */
export const Controller = reviewStory(() => <SegmentedControlController />, {
	case: 'segmented-control-controller',
})
/** `overflow="wrap"` and `overflow="scroll"` inside phone-width containers. */
export const Narrow = reviewStory(() => <SegmentedControlNarrow />, {
	case: 'segmented-control-narrow',
})
/**
 * Composed from the layers: a segmented control from
 * `primitives/segmented-control` and `stylex/segmented-control` only, beside
 * the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <SegmentedControlComposed />,
	{ case: 'segmented-control-composed', name: 'Composed from the layers' },
)
