import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	ScrollAreaBoth,
	ScrollAreaController,
	ScrollAreaHorizontal,
	ScrollAreaInPopover,
	ScrollAreaRtl,
	ScrollAreaTypes,
	ScrollAreaVertical,
} from './scroll-area-cases'
import { ScrollAreaComposed } from './scroll-area-composed'
import {
	ScrollbarsDoubleOverflow,
	ScrollbarsFade,
	ScrollbarsHorizontal,
	ScrollbarsProblem,
} from './scroll-area-docs'

// ScrollArea on UI SDK: one story per demo of FF's Scrollbars docs page ("The
// scrollbar" is prose), then UI SDK's documented states with Glaze's look
// (stories/fluid/scroll-area-cases.tsx).
const meta = { title: 'Fluid/Scroll area' } satisfies Meta

export default meta

export const TheProblem = reviewStory(() => <ScrollbarsProblem />, {
	case: 'docs-scrollbars',
	name: 'The problem',
})
export const TheFade = reviewStory(() => <ScrollbarsFade />, {
	case: 'docs-scrollbars-the-fade',
	name: 'The fade',
})
export const Horizontal = reviewStory(() => <ScrollbarsHorizontal />, {
	case: 'docs-scrollbars-horizontal',
})
/** The x fade right to left: the inline start is the right edge. */
export const HorizontalRtl = reviewStory(
	() => (
		<div dir="rtl">
			<ScrollbarsHorizontal />
		</div>
	),
	{ case: 'docs-scrollbars-horizontal-rtl' },
)
export const DoubleOverflow = reviewStory(() => <ScrollbarsDoubleOverflow />, {
	case: 'docs-scrollbars-double-overflow',
	name: 'Double overflow',
})
/** The default `type="hover"`: the scrollbar shows on hover and while scrolling. */
export const Vertical = reviewStory(() => <ScrollAreaVertical />, {
	case: 'scroll-area-vertical',
})
/** Content that fits: no scrollbar shows, and the viewport is no tab stop. */
export const Fits = reviewStory(() => <ScrollAreaVertical count={3} />, {
	case: 'scroll-area-fits',
})
/** `type="auto"`: shown whenever the content overflows. */
export const Auto = reviewStory(() => <ScrollAreaVertical type="auto" />, {
	case: 'scroll-area-auto',
})
/** Each `type` side by side: hover, scroll, auto, always. */
export const Types = reviewStory(() => <ScrollAreaTypes />, {
	case: 'scroll-area-types',
})
/** A horizontal scrollbar. */
export const HorizontalBar = reviewStory(() => <ScrollAreaHorizontal />, {
	case: 'scroll-area-horizontal',
	name: 'Horizontal bar',
})
/** Both axes: two scrollbars and the corner. */
export const Both = reviewStory(() => <ScrollAreaBoth />, {
	case: 'scroll-area-both',
})
/** Right to left. */
export const Rtl = reviewStory(() => <ScrollAreaRtl />, {
	case: 'scroll-area-rtl',
	name: 'RTL',
})
/** `controller` from `createScrollAreaController()`. */
export const Controller = reviewStory(() => <ScrollAreaController />, {
	case: 'scroll-area-controller',
})
/** A text-only popover body: its viewport is a named tab stop. */
export const InPopover = reviewStory(() => <ScrollAreaInPopover />, {
	case: 'scroll-area-in-popover',
	name: 'In a popover',
})
/**
 * Composed from the layers: a scroll area from `primitives/scroll-area` and
 * `stylex/scroll-area` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <ScrollAreaComposed />, {
	case: 'scroll-area-composed',
	name: 'Composed from the layers',
})
