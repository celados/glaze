import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	TimelineActivity,
	TimelineIcons,
	TimelineRtl,
	TimelineOrderStatus,
	TimelineStepsStates,
	TimelineToned,
} from './timeline-cases'
import { TimelineComposed } from './timeline-composed'

// UI SDK's documented Timeline states with Glaze's look
// (stories/fluid/timeline-cases.tsx).
const meta = { title: 'Fluid/Timeline' } satisfies Meta

export default meta

/** Dated events, newest first. */
export const Activity = reviewStory(() => <TimelineActivity />, {
	case: 'timeline-activity',
})
/** The app's glyphs in the markers. */
export const Icons = reviewStory(() => <TimelineIcons />, {
	case: 'timeline-icons',
})
/** Step indicators in a row: first step, midway, all complete. */
export const Steps = reviewStory(() => <TimelineStepsStates />, {
	case: 'timeline-steps',
})
/** `status` in a column, and `controller.focus()`. */
export const Status = reviewStory(() => <TimelineOrderStatus />, {
	case: 'timeline-status',
})
/** `dir="rtl"`: the row runs from the right. */
export const RightToLeft = reviewStory(() => <TimelineRtl />, {
	case: 'timeline-rtl',
})
/** `color="success"` and `color="gray"`. */
export const Toned = reviewStory(() => <TimelineToned />, {
	case: 'timeline-toned',
})
/**
 * Composed from the layers: steps from `primitives/timeline` and
 * `stylex/timeline` only, beside the pre-bound ones.
 */
export const ComposedFromTheLayers = reviewStory(() => <TimelineComposed />, {
	case: 'timeline-composed',
	name: 'Composed from the layers',
})
