import type { Meta } from 'storybook-solidjs-vite'

import {
	NavLinksDefault,
	NavLinksOverflow,
	NavLinksVertical,
	NavLinksWithIcons,
} from './nav-links-cases'
import { reviewStory } from './review-stage'

// Tabs' underline look (`stylex/nav-links`) for a `<nav>` of the app's own
// `<a>` links with `aria-current="page"`. Style only: no component.
const meta = { title: 'Fluid/Nav links' } satisfies Meta

export default meta

/** Plain page links over a hairline with a sliding hover pill. */
export const Default = reviewStory(() => <NavLinksDefault />, {
	case: 'nav-links-default',
})
/** Icons, zero-shift labels and a disabled link. */
export const WithIcons = reviewStory(() => <NavLinksWithIcons />, {
	case: 'nav-links-with-icons',
})
/** Vertical column with the hairline and active bar on the inline-start edge. */
export const Vertical = reviewStory(() => <NavLinksVertical />, {
	case: 'nav-links-vertical',
})
/** Narrow horizontal row overflowing sideways with a scroll-driven edge fade. */
export const Overflow = reviewStory(() => <NavLinksOverflow />, {
	case: 'nav-links-overflow',
})
