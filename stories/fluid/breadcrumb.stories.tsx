import type { Meta } from 'storybook-solidjs-vite'

import {
	BreadcrumbCompact,
	BreadcrumbDefault,
	BreadcrumbMenus,
	BreadcrumbPlain,
	BreadcrumbRtl,
	BreadcrumbTruncation,
} from './breadcrumb-cases'
import { reviewStory } from './review-stage'

// The breadcrumb look (`stylex/breadcrumb`) on the app's own nav, list and
// links (stories/fluid/breadcrumb-cases.tsx). Style only: no component.
const meta = { title: 'Fluid/Breadcrumb' } satisfies Meta

export default meta

/** Links with glyphs, then the current page. */
export const Default = reviewStory(() => <BreadcrumbDefault />, {
	case: 'breadcrumb-default',
})
/** `size: 'compact'` beside the default. */
export const Compact = reviewStory(() => <BreadcrumbCompact />, {
	case: 'breadcrumb-compact',
})
/** Without the separator. */
export const Plain = reviewStory(() => <BreadcrumbPlain />, {
	case: 'breadcrumb-plain',
})
/** Long names cut with an ellipsis. */
export const Truncation = reviewStory(() => <BreadcrumbTruncation />, {
	case: 'breadcrumb-truncation',
})
/** A step's menu and the collapsed middle, on UI SDK's Menu. */
export const Menus = reviewStory(() => <BreadcrumbMenus />, {
	case: 'breadcrumb-menus',
})
/** `dir="rtl"`. */
export const RightToLeft = reviewStory(() => <BreadcrumbRtl />, {
	case: 'breadcrumb-rtl',
})
