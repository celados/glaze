import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { onPage } from '../styles/ground.stylex'
import { anchoredMotionStyles, popupStyles } from '../styles/popup.stylex'
import { sizeThemes } from '../styles/theme-names'
import { triggerMenuStyles as s } from '../styles/trigger-menu.stylex'
import { toSolid } from './compose'
import { menuStyleList } from './menu'

// `@celados/glaze/stylex/trigger-menu`: the Fluid trigger menu, one function
// per part, on UI SDK's Trigger Menu (`@celados/glaze/primitives/trigger-menu`).
// The raw styles are src/styles/trigger-menu.stylex.ts; the rows are
// `stylex/menu`'s. The field is the app's (a Glaze `FieldControl` rendering
// the `TriggerMenuInput`, or a TokenInput's editor).
//
// The structure the selectors assume (the contract):
//
//   <TriggerMenu triggers={…}>
//     <TriggerMenuInput />                         the field (its look is the field's)
//     <TriggerMenuHint {...hint()} />              ghost text, placed at the caret by UI SDK
//     <TriggerMenuStatus {...status()} />          visually hidden polite status
//     <TriggerMenuContent {...content()}>          the popup
//       <ScrollArea styles={list.scrollArea}>      Glaze's ScrollArea: pass the
//         <ScrollAreaViewport styles={list.scrollViewport}>   lists, not the
//           <ScrollAreaContent styles={list.scrollContent}>   functions
//             <TriggerMenuEmpty {...empty()} />
//             <TriggerMenuList {...list()}>
//               <TriggerMenuItem {...item()}>      `role="option"`
//                 <TriggerMenuItemIcon {...itemIcon()}><Icon {...itemIconGlyph()} /></…>
//                 <span {...itemText()}>
//                   <span {...itemLabel()}>Hollis Grant</span>
//                   <span {...itemDescription()}>…</span>
//                 </span>
//               </TriggerMenuItem>
//               <TriggerMenuGroup {...group()}><TriggerMenuGroupLabel {...groupLabel()} />…</…>
//               <TriggerMenuSeparator {...separator()} />
//
// - The popup never presents as a sheet: its enter and exit are the anchored
//   popup motion (popup.stylex.ts) on `data-starting-style` /
//   `data-ending-style`. It reads `--available-width`, `--available-height`
//   and `--transform-origin` and sets none of UI SDK's own properties; the
//   ScrollArea takes its max height with `max-height: inherit`.
// - The highlight is Menu's sliding surface: on the scroll content,
//   `attachFluidHover` with `rows: '[data-slot="trigger-menu-item"]'`,
//   `follow: 'data-highlighted'` and `highlight: highlight()`.
// - A row lights through `data-highlighted` (Menu's rows; focus stays in the
//   field, so the soft fill is the highlight): its glyph, label and
//   description must sit inside it. `data-disabled` dims it.
// - `empty` shows only while UI SDK marks it `data-empty` or `data-loading`;
//   `list` fades while `aria-busy="true"`.

export type TriggerMenuStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type TriggerMenuPart =
	| 'content'
	| 'scrollArea'
	| 'scrollViewport'
	| 'scrollContent'
	| 'list'
	| 'empty'
	| 'highlight'
	| 'item'
	| 'itemIcon'
	| 'itemIconGlyph'
	| 'itemText'
	| 'itemLabel'
	| 'itemDescription'
	| 'group'
	| 'groupLabel'
	| 'separator'
	| 'hint'
	| 'status'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element, and for Glaze's ScrollArea, whose `styles` prop takes them
 * (`triggerMenuStyleList().scrollViewport`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function triggerMenuStyleList(
	options: TriggerMenuStyleOptions = {},
): Record<TriggerMenuPart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	const menu = menuStyleList(options)
	return {
		content: [
			...onPage,
			popupStyles.inPlace,
			s.surface,
			anchoredMotionStyles.moderate,
			size,
		] as StyleXStyles[],
		scrollArea: menu.scrollArea,
		scrollViewport: menu.scrollViewport,
		scrollContent: menu.scrollContent,
		list: [s.list] as StyleXStyles[],
		empty: [s.empty] as StyleXStyles[],
		highlight: menu.highlight,
		item: menu.item,
		itemIcon: menu.itemIcon,
		itemIconGlyph: menu.itemIconGlyph,
		itemText: menu.itemText,
		itemLabel: menu.itemLabel,
		itemDescription: menu.itemDescription,
		group: menu.group,
		groupLabel: menu.groupLabel,
		separator: menu.separator,
		hint: [s.hint] as StyleXStyles[],
		status: [s.status] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TriggerMenuPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid trigger menu as part functions, one per element of the structure
 * above. Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const t = triggerMenuStyle(); <TriggerMenuContent {...t.content()}>…
 * <TriggerMenuItem {...t.item()} value="hollis" label="Hollis Grant">…`
 *
 * The popup's enter and exit are CSS on UI SDK's `data-starting-style` /
 * `data-ending-style` (the `moderate` spring), as the HoverCard's.
 */
export function triggerMenuStyle(
	options?: TriggerMenuStyleOptions,
): Record<TriggerMenuPart, TriggerMenuPartStyle> {
	const list = triggerMenuStyleList(options)
	const parts = {} as Record<TriggerMenuPart, TriggerMenuPartStyle>
	for (const part of Object.keys(list) as TriggerMenuPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
