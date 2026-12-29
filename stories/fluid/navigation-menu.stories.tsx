import type { Meta } from 'storybook-solidjs-vite'

import {
	NavigationMenuCentered,
	NavigationMenuController,
	NavigationMenuCurrentSection,
	NavigationMenuDefault,
	NavigationMenuDisabledItem,
	NavigationMenuKeepMounted,
	NavigationMenuNoViewport,
	NavigationMenuOpen,
	NavigationMenuWidePanel,
} from './navigation-menu-cases'
import { NavigationMenuComposed } from './navigation-menu-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented NavigationMenu states with Glaze's look
// (stories/fluid/navigation-menu-cases.tsx).
const meta = { title: 'Fluid/Navigation menu' } satisfies Meta

export default meta

/** Closed; hover or press a trigger. */
export const Default = reviewStory(() => <NavigationMenuDefault />, {
	case: 'navigation-menu-default',
})
/** A panel open at first. */
export const Open = reviewStory(() => <NavigationMenuOpen />, {
	case: 'navigation-menu-open',
})
/** A panel the app's body styles widen past the 560px default. */
export const WidePanel = reviewStory(() => <NavigationMenuWidePanel />, {
	case: 'navigation-menu-wide-panel',
})
/** Without a viewport. */
export const NoViewport = reviewStory(() => <NavigationMenuNoViewport />, {
	case: 'navigation-menu-no-viewport',
})
/** A disabled trigger. */
export const DisabledItem = reviewStory(() => <NavigationMenuDisabledItem />, {
	case: 'navigation-menu-disabled-item',
})
/** Closed panels kept in the page (`keepMounted`). */
export const KeepMounted = reviewStory(() => <NavigationMenuKeepMounted />, {
	case: 'navigation-menu-keep-mounted',
})
/** Centered in the page. */
export const Centered = reviewStory(() => <NavigationMenuCentered />, {
	case: 'navigation-menu-centered',
})
/** A trigger and a bar link marked as holding the current page's section. */
export const CurrentSection = reviewStory(
	() => <NavigationMenuCurrentSection />,
	{ case: 'navigation-menu-current-section' },
)
/** `controller` from `createNavigationMenuController()`. */
export const Controller = reviewStory(() => <NavigationMenuController />, {
	case: 'navigation-menu-controller',
})
/**
 * Composed from the layers: a navigation menu from `primitives/navigation-menu`
 * and `stylex/navigation-menu` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <NavigationMenuComposed />,
	{ case: 'navigation-menu-composed', name: 'Composed from the layers' },
)
