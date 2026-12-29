import type { Meta } from 'storybook-solidjs-vite'

import {
	MenubarBasic,
	MenubarController,
	MenubarDisabled,
	MenubarFromData,
	MenubarLong,
	MenubarNativeProps,
	MenubarRtl,
	MenubarVertical,
} from './menubar-cases'
import { MenubarComposed } from './menubar-composed'
import { reviewStory } from './review-stage'

// The UI SDK Menubar's documented states with Glaze's look
// (stories/fluid/menubar-cases.tsx; docs/ui-sdk-migration/components/menubar.md).
const meta = { title: 'Fluid/Menubar' } satisfies Meta

export default meta

/** File, Edit and View: submenus, shortcuts, checkboxes and radios. */
export const Basic = reviewStory(() => <MenubarBasic />, {
	case: 'menubar-basic',
})
/** `orientation="vertical"`. */
export const Vertical = reviewStory(() => <MenubarVertical />, {
	case: 'menubar-vertical',
})
/** A disabled trigger, and a disabled bar. */
export const Disabled = reviewStory(() => <MenubarDisabled />, {
	case: 'menubar-disabled',
})
/** Menus from `items`. */
export const FromData = reviewStory(() => <MenubarFromData />, {
	case: 'menubar-from-data',
})
/** A long menu scrolls. */
export const Long = reviewStory(() => <MenubarLong />, {
	case: 'menubar-long',
})
/** `createMenubarController()`. */
export const Controller = reviewStory(() => <MenubarController />, {
	case: 'menubar-controller',
})
/** Right to left. */
export const Rtl = reviewStory(() => <MenubarRtl />, { case: 'menubar-rtl' })
/** Native attributes, `class`, `style` and a handler on the bar. */
export const NativeProps = reviewStory(() => <MenubarNativeProps />, {
	case: 'menubar-native-props',
})
/**
 * Composed from the layers: a menubar from `primitives/menubar`,
 * `primitives/menu`, `primitives/scroll-area` and the style functions only,
 * beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <MenubarComposed />, {
	case: 'menubar-composed',
	name: 'Composed from the layers',
})
