import type { Meta } from 'storybook-solidjs-vite'

import {
	MenuBasic,
	MenuCheckboxAndRadio,
	MenuContext,
	MenuController,
	MenuDescriptions,
	MenuFromData,
	MenuHints,
	MenuLinks,
	MenuStaysOpen,
	MenuSubmenus,
	MenuWorkspaceSwitcher,
} from './menu-cases'
import { MenuComposed } from './menu-composed'
import { reviewStory } from './review-stage'

// The UI SDK Menu's documented states with Glaze's look
// (stories/fluid/menu-cases.tsx; docs/ui-sdk-migration/components/menu.md).
const meta = { title: 'Fluid/Menu' } satisfies Meta

export default meta

/** Glyphs, shortcut hints, a disabled and a destructive row. */
export const Basic = reviewStory(() => <MenuBasic />, { case: 'menu-basic' })
/** A description under each label. */
export const Descriptions = reviewStory(() => <MenuDescriptions />, {
	case: 'menu-descriptions',
})
/** End-aligned hints beside labels, truncating and hiding when space narrows. */
export const Hints = reviewStory(() => <MenuHints />, {
	case: 'menu-hints',
})
/** Checkbox rows and a radio group. */
export const CheckboxAndRadio = reviewStory(() => <MenuCheckboxAndRadio />, {
	case: 'menu-checkbox-and-radio',
})
/** A workspace switcher: tiles lead radio rows, a plain action row follows. */
export const WorkspaceSwitcher = reviewStory(() => <MenuWorkspaceSwitcher />, {
	case: 'menu-workspace-switcher',
})
/** Nested submenus. */
export const Submenus = reviewStory(() => <MenuSubmenus />, {
	case: 'menu-submenus',
})
/** Link rows rendered as `<a href>`. */
export const Links = reviewStory(() => <MenuLinks />, { case: 'menu-links' })
/** `closeOnSelect={false}`. */
export const StaysOpen = reviewStory(() => <MenuStaysOpen />, {
	case: 'menu-stays-open',
})
/** A context menu on an area. */
export const ContextMenu = reviewStory(() => <MenuContext />, {
	case: 'menu-context',
})
/** `items`: a menu from data. */
export const FromData = reviewStory(() => <MenuFromData />, {
	case: 'menu-from-data',
})
/** `createMenuController()`: one menu for every row. */
export const Controller = reviewStory(() => <MenuController />, {
	case: 'menu-controller',
})
/**
 * Composed from the layers: a menu from `primitives/menu`,
 * `primitives/scroll-area` and `stylex/menu` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <MenuComposed />, {
	case: 'menu-composed',
	name: 'Composed from the layers',
})
