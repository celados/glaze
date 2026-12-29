import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { menubarStyles as s } from '../styles/menubar.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/menubar`: the Fluid menubar, one function per part,
// on UI SDK's Menubar (`@celados/glaze/primitives/menubar`) and the Menus inside
// it (`@celados/glaze/primitives/menu`). The raw styles are
// src/styles/menubar.stylex.ts; the popups and rows are `stylex/menu`'s.
//
// The structure the selectors assume (the contract):
//
//   <Menubar {...root()} aria-label="Application">   `role="menubar"`
//     <Menu>
//       <MenuTrigger {...trigger()}>File</MenuTrigger>  a `role="menuitem"`
//       <MenuContent {...menuStyle().content()}>…</MenuContent>
//     </Menu>
//     …
//   </Menubar>
//
// - States are UI SDK's attributes: `data-orientation` (`horizontal`,
//   `vertical`) on the bar; `data-open` on the trigger whose menu is open and
//   `aria-disabled="true"` on a disabled trigger (the bar's `disabled`, or the
//   trigger's own). A disabled trigger keeps its pointer events (UI SDK ignores
//   its presses) and loses the hover fill.
// - The trigger's keyboard ring is `:focus-visible`: UI SDK moves real focus
//   between triggers.
// - The pre-bound `Menubar` (`@celados/glaze/menubar`) puts `trigger()` on the
//   Glaze `MenuTrigger`s inside it; spread it yourself only on UI SDK's parts.

export type MenubarStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type MenubarPart = 'root' | 'trigger'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`menubarStyleList().trigger`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function menubarStyleList(
	options: MenubarStyleOptions = {},
): Record<MenubarPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.bar,
		] as StyleXStyles[],
		trigger: [s.trigger] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type MenubarPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid menubar as part functions, one per element of the structure above;
 * each part takes extra StyleX styles (or a `stylex.createTheme` theme), which
 * compose after its own and win conflicts:
 *
 * `const m = menubarStyle(); <Menubar {...m.root()}><Menu><MenuTrigger
 * {...m.trigger()}>File</MenuTrigger>…`
 *
 * The trigger's state changes are CSS transitions; no motion function is
 * needed.
 */
export function menubarStyle(
	options?: MenubarStyleOptions,
): Record<MenubarPart, MenubarPartStyle> {
	const list = menubarStyleList(options)
	return {
		root: (...styles) => toSolid(stylex.props(...list.root, ...styles)),
		trigger: (...styles) => toSolid(stylex.props(...list.trigger, ...styles)),
	}
}
