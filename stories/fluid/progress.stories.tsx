import type { Meta } from 'storybook-solidjs-vite'

import {
	Bar,
	Column,
	ProgressColumn,
	ProgressConditional,
	ProgressFormats,
	ProgressNativeProps,
	ProgressOutsideValue,
	ProgressResolve,
	ProgressRtl,
	ProgressStepper,
	ProgressValues,
	Ring,
} from './progress-cases'
import { ProgressComposed } from './progress-composed'
import { reviewStory } from './review-stage'

// FF has no progress primitive. The bar is CarouselDots' progress pill, the
// ring is the Button's loading glyph. The states are UI SDK's documented
// Progress states with Glaze's look (stories/fluid/progress-cases.tsx).
const meta = { title: 'Fluid/Progress' } satisfies Meta

export default meta

/** One bar at 40%, label and value above it. */
export const Linear = reviewStory(
	() => (
		<ProgressColumn>
			<Bar value={40} label="Uploading" />
		</ProgressColumn>
	),
	{ case: 'fluid-progress', mode: 'linear' },
)

/** Empty, partial and complete. */
export const LinearValues = reviewStory(() => <ProgressValues />, {
	case: 'fluid-progress',
	mode: 'linear-values',
})

/** `orientation="vertical"`: the capsule stands and fills upward. */
export const Vertical = reviewStory(() => <Column value={40} label="Disk" />, {
	case: 'fluid-progress',
	mode: 'vertical',
})

/** Unknown amount standing: the pill sweeps upward. */
export const VerticalIndeterminate = reviewStory(
	() => <Column value={null} label="Disk" />,
	{ case: 'fluid-progress', mode: 'vertical-indeterminate' },
)

/** Unknown amount: a pill sweeping the track (reduced motion: a fade). */
export const Indeterminate = reviewStory(
	() => <Bar value={null} label="Preparing" />,
	{ case: 'fluid-progress', mode: 'indeterminate' },
)

/** The fill springs (FF `moderate`) when the value changes. */
export const Animated = reviewStory(() => <ProgressStepper />, {
	case: 'fluid-progress',
	mode: 'animated',
})

/** The ring on the Spinner's box (the density's control height). */
export const Circular = reviewStory(() => <ProgressValues ring />, {
	case: 'fluid-progress',
	mode: 'circular',
})

/** Unknown amount on the ring: the Spinner's travel and dash breathing. */
export const CircularIndeterminate = reviewStory(
	() => <Ring value={null} label="Preparing" />,
	{ case: 'fluid-progress', mode: 'circular-indeterminate' },
)

/** The app holds the value; a button outside the progress sets it. */
export const OutsideValue = reviewStory(() => <ProgressOutsideValue />, {
	case: 'progress-outside-value',
})

/** Indeterminate until Resolve gives a value; Unknown takes it away again. */
export const Resolve = reviewStory(() => <ProgressResolve />, {
	case: 'progress-resolve',
})

/** Right to left. */
export const Rtl = reviewStory(() => <ProgressRtl />, { case: 'progress-rtl' })

/** `min` / `max`, `format` and `getValueLabel`. */
export const Formats = reviewStory(() => <ProgressFormats />, {
	case: 'progress-formats',
})

/** Native attributes, a class function, `style` and `render` on the root. */
export const NativeProps = reviewStory(() => <ProgressNativeProps />, {
	case: 'progress-native-props',
})
/**
 * Composed from the layers: a bar and a ring from `primitives/progress` and
 * `stylex/progress` only, beside the pre-bound ones.
 */
export const ComposedFromTheLayers = reviewStory(() => <ProgressComposed />, {
	case: 'progress-composed',
	name: 'Composed from the layers',
})

export const Conditional = reviewStory(() => <ProgressConditional />, {
	case: 'progress-conditional',
})
