import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'
import {
	TabsController,
	TabsDisabled,
	TabsFindInPage,
	TabsKeepMounted,
	TabsKeyboard,
	TabsLinks,
	TabsNativeProps,
	TabsPanelsFirst,
	TabsResize,
	TabsRtl,
	TabsUnderlineManual,
} from './tabs-cases'
import { TabsComposed } from './tabs-composed'
import {
	TabsActiveLabelExample,
	TabsDocsExample,
	TabsWithIconsExample,
} from './tabs-docs'
import {
	TabsUnderlineExample,
	TabsUnderlinePageExample,
	TabsVariantSwitchExample,
} from './tabs-underline-docs'
import { TabsVerticalExample } from './tabs-vertical-docs'

// Tabs on UI SDK (docs/ui-sdk-migration/components/tabs.md), two looks (`variant`):
// - subtle (default): one story per example section of FF's Tabs docs page
//   (reference cases `docs-tabs[-<section>]`); the page has no playground;
// - underline: Glaze-only (no FF counterpart).
// The rest are UI SDK's documented Tabs states with Glaze's look
// (stories/fluid/tabs-cases.tsx). The `Fixture*` states are scenarios of the
// `fluid-tabs` case of the fluid fixture (stories/previews/fluid-fixture*.tsx).
const meta = { title: 'Fluid/Tabs' } satisfies Meta

export default meta

export const Basic = reviewStory(() => <TabsDocsExample />, {
	case: 'docs-tabs',
})
export const WithIcons = reviewStory(() => <TabsWithIconsExample />, {
	case: 'docs-tabs-with-icons',
})
export const ActiveLabel = reviewStory(() => <TabsActiveLabelExample />, {
	case: 'docs-tabs-active-label',
	name: 'Active label',
})

export const UnderlineBasic = reviewStory(() => <TabsUnderlineExample />, {
	case: 'tabs-underline',
	name: 'Underline: Basic',
})
export const UnderlineWithIcons = reviewStory(
	() => <TabsUnderlineExample icons />,
	{ case: 'tabs-underline-icons', name: 'Underline: With icons' },
)
export const UnderlinePageLevel = reviewStory(
	() => <TabsUnderlinePageExample />,
	{ case: 'tabs-underline-page', name: 'Underline: Page-level' },
)
export const VariantSwitch = reviewStory(() => <TabsVariantSwitchExample />, {
	case: 'tabs-variant-switch',
	name: 'Variant switch',
})

/** `orientation="vertical"`: a column beside the panels, Up and Down move. */
export const VerticalSubtle = reviewStory(
	() => <TabsVerticalExample variant="subtle" />,
	{ case: 'tabs-vertical-subtle', name: 'Vertical: Subtle' },
)
export const VerticalUnderline = reviewStory(
	() => <TabsVerticalExample variant="underline" />,
	{ case: 'tabs-vertical-underline', name: 'Vertical: Underline' },
)

export const Fixture = fluidStory('fluid-tabs', 'default')
export const FixtureIcons = fluidStory('fluid-tabs', 'icons')
export const FixtureActiveLabel = fluidStory('fluid-tabs', 'active-label')

/** `disabled`: focusable by the arrows, never selected. */
export const Disabled = reviewStory(() => <TabsDisabled />, {
	case: 'tabs-disabled',
})
/** `activation="automatic"` and `loop={false}`. */
export const Keyboard = reviewStory(() => <TabsKeyboard />, {
	case: 'tabs-keyboard',
})
/** `activation="manual"` on underline (panels that load asynchronously). */
export const UnderlineManual = reviewStory(() => <TabsUnderlineManual />, {
	case: 'tabs-underline-manual',
	name: 'Underline: manual activation',
})
/** A typed controlled value, `controller`, a refused change and `null`. */
export const Controller = reviewStory(() => <TabsController />, {
	case: 'tabs-controller',
})
/** `keepMounted` keeps a panel's draft. */
export const KeepMounted = reviewStory(() => <TabsKeepMounted />, {
	case: 'tabs-keep-mounted',
	name: 'Keep mounted',
})
/** `hiddenUntilFound`: find in page reaches hidden panels. */
export const FindInPage = reviewStory(() => <TabsFindInPage />, {
	case: 'tabs-find-in-page',
	name: 'Find in page',
})
/** Tabs that navigate: links, the value derived from the route (was `TabsNav`). */
export const LinksUnderline = reviewStory(
	() => <TabsLinks variant="underline" />,
	{ case: 'tabs-links-underline', name: 'Links: Underline' },
)
export const LinksSubtle = reviewStory(
	() => <TabsLinks variant="subtle" icons />,
	{ case: 'tabs-links-subtle', name: 'Links: Subtle' },
)
export const LinksRouter = reviewStory(
	() => <TabsLinks variant="underline" router />,
	{ case: 'tabs-links-router', name: 'Links: Router link' },
)
/** Right to left, horizontal and vertical. */
export const Rtl = reviewStory(() => <TabsRtl />, { case: 'tabs-rtl' })
/** The selected tab resizes; the indicator follows. */
export const Resize = reviewStory(() => <TabsResize />, {
	case: 'tabs-resize',
})
/** A bottom tab bar: panels before the list. */
export const PanelsFirst = reviewStory(() => <TabsPanelsFirst />, {
	case: 'tabs-panels-first',
	name: 'Panels first',
})
/** Native attributes, handlers and `render` on the parts. */
export const NativeProps = reviewStory(() => <TabsNativeProps />, {
	case: 'tabs-native-props',
})
/**
 * Composed from the layers: tabs from `primitives/tabs` (the indicator
 * included) and `stylex/tabs` only, beside the pre-bound ones.
 */
export const ComposedFromTheLayers = reviewStory(() => <TabsComposed />, {
	case: 'tabs-composed',
	name: 'Composed from the layers',
})
