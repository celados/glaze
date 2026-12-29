import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	ToolbarAllDisabled,
	ToolbarBasic,
	ToolbarController,
	ToolbarDisabled,
	ToolbarField,
	ToolbarGroups,
	ToolbarLinks,
	ToolbarMenu,
	ToolbarNativeProps,
	ToolbarNoLoop,
	ToolbarShortcuts,
	ToolbarVertical,
} from './toolbar-cases'
import { ToolbarComposed } from './toolbar-composed'

// The Toolbar on UI SDK with FF's ghost buttons
// (docs/ui-sdk-migration/components/toolbar.md).
const meta = { title: 'Fluid/Toolbar' } satisfies Meta

export default meta

/** Buttons, toggles and a link with one tab stop. */
export const Basic = reviewStory(() => <ToolbarBasic />, {
	case: 'toolbar-basic',
})

/** `variant="ghost"`: no frame, for a toolbar inside another surface. */
export const Ghost = reviewStory(() => <ToolbarBasic variant="ghost" />, {
	case: 'toolbar-ghost',
})

/** Shortcuts at the end of text buttons; a tooltip that describes. */
export const Shortcuts = reviewStory(() => <ToolbarShortcuts />, {
	case: 'toolbar-shortcuts',
})

/** Raised on the card surface. */
export const Surface = reviewStory(() => <ToolbarBasic surface />, {
	case: 'toolbar-surface',
})

/** A menu trigger through a toolbar button. */
export const WithMenu = reviewStory(() => <ToolbarMenu />, {
	case: 'toolbar-menu',
})

/** A text field among the buttons. */
export const Field = reviewStory(() => <ToolbarField />, {
	case: 'toolbar-field',
})

/** Named groups and a toggle group. */
export const Groups = reviewStory(() => <ToolbarGroups />, {
	case: 'toolbar-groups',
})

/** A vertical toolbar. */
export const Vertical = reviewStory(() => <ToolbarVertical />, {
	case: 'toolbar-vertical',
})

/** Disabled items: reachable, skipped, in a disabled group. */
export const Disabled = reviewStory(() => <ToolbarDisabled />, {
	case: 'toolbar-disabled',
})

/** A disabled toolbar. */
export const AllDisabled = reviewStory(() => <ToolbarAllDisabled />, {
	case: 'toolbar-all-disabled',
})

/** Arrows stop at the ends. */
export const NoLoop = reviewStory(() => <ToolbarNoLoop />, {
	case: 'toolbar-no-loop',
})

/** Links that look like the buttons. */
export const Links = reviewStory(() => <ToolbarLinks />, {
	case: 'toolbar-links',
})

/** A controller focuses the toolbar. */
export const Controller = reviewStory(() => <ToolbarController />, {
	case: 'toolbar-controller',
})

/** Native attributes on the root and a button. */
export const NativeProps = reviewStory(() => <ToolbarNativeProps />, {
	case: 'toolbar-native-props',
})

/** From the public layers only, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(() => <ToolbarComposed />, {
	case: 'toolbar-composed',
	name: 'Composed from the layers',
})
