import * as Sdk from '@ui-sdk/solid/menubar'
import { createContext, omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { MenubarStyleOptions } from '../stylex/menubar'

import { withStyleX } from '../stylex/compose'
import { menubarStyle } from '../stylex/menubar'

// The Fluid menubar on UI SDK's Menubar
// (docs/ui-sdk-migration/components/menubar.md). UI SDK owns the `menubar`
// role, its one tab stop and the arrow keys between triggers and open menus,
// switching menus under the pointer, the shared `modal`, disabling and the
// controller. Each Glaze `Menu` inside joins it on its own (UI SDK: "There are
// no separate menubar trigger or item components"); its popup and rows are
// Menu's. Glaze adds the bar's look; a Glaze `MenuTrigger` of a menu in the bar
// takes the bar's ghost look (`menubarStyle().trigger()`) through
// `MenubarLookContext`, as a tab takes Tabs' look. Built from public layers
// only: `primitives/menubar` and `stylex/menubar`.

export {
	createMenubarController,
	type MenubarController,
	type MenubarOrientation,
	type MenubarState,
} from '@ui-sdk/solid/menubar'

/**
 * The bar's look for the triggers of the menus inside it: a Glaze `Menu` reads
 * it and its `MenuTrigger` wears `menubarStyle({ size }).trigger()`. Null
 * outside a bar, and inside a menu's popup (a menu there is not the bar's).
 */
export const MenubarLookContext = createContext<{
	size: () => MenubarStyleOptions['size']
} | null>(null)

type MenubarOwn = {
	/** Pins the bar's triggers to one density step; omitted, the size theme. */
	size?: MenubarStyleOptions['size']
	/**
	 * StyleX overrides for the bar, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Menubar` props verbatim (docs: `@ui-sdk/solid`
 * `components/menubar.md`): `orientation`, `loop`, `disabled`, `modal` (the
 * `modal` of every menu inside that sets none), `controller`
 * (`createMenubarController()`), `render`, `children` (the `Menu`s) and the
 * `<div>`'s own attributes and handlers, which land on the bar. Name it with
 * `aria-label`.
 */
export type MenubarProps = Omit<
	ComponentProps<typeof Sdk.Menubar>,
	keyof MenubarOwn
> &
	MenubarOwn

/**
 * An application's menus in one bar with one tab stop: Left and Right (Up and
 * Down when vertical) move between the triggers and between open menus, and
 * pointing at another trigger switches an open menu. Put Glaze `Menu`s inside:
 * their `MenuTrigger`s take the bar's look.
 */
export function Menubar(props: MenubarProps) {
	return (
		<MenubarLookContext value={{ size: () => props.size }}>
			<Sdk.Menubar
				{...omit(props, 'size', 'styles', 'class', 'style')}
				{...withStyleX(
					() => menubarStyle({ size: props.size }).root(props.styles),
					props,
				)}
			/>
		</MenubarLookContext>
	)
}
