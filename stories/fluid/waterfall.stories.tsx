import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	WaterfallCompact,
	WaterfallLarge,
	WaterfallNative,
	WaterfallNested,
	WaterfallNetwork,
	WaterfallReasons,
	WaterfallTones,
	WaterfallZoom,
} from './waterfall-cases'

// Waterfall on UI SDK (docs/ui-sdk-migration/components/waterfall.md).
const meta = { title: 'Fluid/Waterfall' } satisfies Meta

export default meta

/** Network requests: a size column, a mark, bar labels, selection. */
export const Network = reviewStory(() => <WaterfallNetwork />, {
	case: 'waterfall-network',
})
export const Compact = reviewStory(() => <WaterfallCompact />, {
	case: 'waterfall-compact',
})
/** A nested trace with its spans open. */
export const Expanded = reviewStory(() => <WaterfallNested />, {
	case: 'waterfall-expanded',
})
/** Every span collapsed. */
export const Collapsed = reviewStory(() => <WaterfallNested collapsed />, {
	case: 'waterfall-collapsed',
})
/** A span selected. */
export const Selected = reviewStory(
	() => <WaterfallNested selected="gateway" />,
	{ case: 'waterfall-selected' },
)
/** Status tones on the bars. */
export const Tones = reviewStory(() => <WaterfallTones />, {
	case: 'waterfall-tones',
})
/** `range`: zoom and pan. */
export const Zoom = reviewStory(() => <WaterfallZoom />, {
	case: 'waterfall-zoom',
})
/** Selection and expansion reported with their reasons. */
export const Reasons = reviewStory(() => <WaterfallReasons />, {
	case: 'waterfall-reasons',
})
/** A trace of 2,000 spans. */
export const Large = reviewStory(() => <WaterfallLarge />, {
	case: 'waterfall-large',
})
/** Native attributes and handlers; no header. */
export const Native = reviewStory(() => <WaterfallNative />, {
	case: 'waterfall-native',
})
