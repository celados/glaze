import type { Meta } from 'storybook-solidjs-vite'

import { MarqueeBadges, MarqueeLogos } from './marquee-cases'
import { reviewStory } from './review-stage'

// The Marquee: a CSS loop over its content and an inert copy (style-only,
// `stylex/marquee`).
const meta = { title: 'Fluid/Marquee' } satisfies Meta

export default meta

/** Scrolling to the start; pauses under the pointer and on focus. */
export const Default = reviewStory(() => <MarqueeLogos />, {
	case: 'marquee-default',
})

/** `reverse`: scrolling to the end. */
export const Reverse = reviewStory(() => <MarqueeLogos reverse />, {
	case: 'marquee-reverse',
})

/** `vertical`: a column scrolling upward. */
export const Vertical = reviewStory(() => <MarqueeLogos vertical />, {
	case: 'marquee-vertical',
})

/** `paused`: held still. */
export const Paused = reviewStory(() => <MarqueeLogos paused />, {
	case: 'marquee-paused',
})

/** `pauseOnHover={false}`: keeps running under the pointer. */
export const KeepsRunning = reviewStory(
	() => <MarqueeLogos pauseOnHover={false} />,
	{ case: 'marquee-keeps-running' },
)

/** Right to left: scrolling the other way. */
export const RightToLeft = reviewStory(
	() => (
		<div dir="rtl">
			<MarqueeLogos />
		</div>
	),
	{ case: 'marquee-rtl' },
)

/** Badges with a shorter `duration`. */
export const Badges = reviewStory(() => <MarqueeBadges />, {
	case: 'marquee-badges',
})
