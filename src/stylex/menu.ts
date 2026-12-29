import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { onPage } from '../styles/ground.stylex'
import { kbdStyles } from '../styles/kbd.stylex'
import { menuStyles as s } from '../styles/menu.stylex'
import { popupMotionStyles, popupStyles } from '../styles/popup.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/menu`: the Fluid dropdown and context menu, one
// function per part, on UI SDK's Menu (`@celados/glaze/primitives/menu`). The
// raw styles are src/styles/menu.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <MenuContent {...content()}>                 the popup, `role="menu"`
//     <ScrollArea styles={list.scrollArea}>      Glaze's ScrollArea: pass the
//       <ScrollAreaViewport styles={list.scrollViewport}>   lists, not the
//         <ScrollAreaContent styles={list.scrollContent}>   functions
//           <MenuItem {...item()}>               also MenuCheckboxItem,
//             <MenuItemIcon {...itemIcon()}>     MenuRadioItem, MenuSubTrigger
//               <Icon {...itemIconGlyph()} />
//             </MenuItemIcon>
//             <span {...itemText()}>
//               <span {...itemLabel()}>Rename</span>
//               <span {...itemDescription()}>…</span>
//             </span>
//             <MenuShortcut {...shortcut()}>     a row with `shortcut`: one
//               <kbd {...shortcutKey()}>⌘</kbd>  cap per key
//             </MenuShortcut>
//           </MenuItem>
//           <MenuCheckboxItem {...item()}>    also MenuRadioItem: the same
//             …                               parts, then, last in the row:
//             <MenuItemIndicator keepMounted {...indicator()}>
//               <svg {...check()}><path pathLength="1" {...checkPath()} /></svg>
//             </MenuItemIndicator>
//           </MenuCheckboxItem>
//           <MenuSubTrigger {...item()}>… <svg {...chevron()} /></MenuSubTrigger>
//           <MenuGroup {...group()}><MenuGroupLabel {...groupLabel()} />…</MenuGroup>
//           <MenuSeparator {...separator()} />
//
// - The highlight is one surface sliding under the rows: on the scroll
//   content, `ref={motion((el) => attachFluidHover(el, { rows: '[role^="menuitem"]',
//   follow: 'data-highlighted', highlight: highlight() }))}` (`@celados/glaze/motion`,
//   `@celados/glaze/motion/fluid-hover`). A submenu's list owns its own rows.
// - States are UI SDK's attributes: `data-highlighted`, `data-disabled`,
//   `data-destructive`, `data-pending` on a row, `data-checked` on a checkbox
//   or radio row (which also takes the neutral `colors.active` fill), `data-open` on a submenu's trigger, `data-nested` and
//   `data-presentation` (`popover`, `sheet`) on the popup, `data-modality` on
//   the document (the keyboard ring).
// - A row's label, glyph, tick and chevron light through its row's
//   `[role^="menuitem"]` (TriggerMenu's `[role="option"]`) with `data-highlighted` / `data-checked` (or an open
//   submenu trigger's `data-open`): they must sit inside the row. A destructive row's label and glyph take the danger ink
//   through `:is([data-destructive] *)`.
// - The popup reads `--anchor-width`, `--available-width`,
//   `--available-height` and `--transform-origin` and sets none of UI SDK's
//   own properties or variables. `scrollArea` and `scrollViewport` take its
//   max height with `max-height: inherit`.

export type MenuStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * Set on a row that renders `itemHintSlot`: the label's `itemText` sizes to
	 * its own width so the hint takes only the remaining room.
	 */
	hinted?: boolean
}

type MenuPart =
	| 'content'
	| 'scrollArea'
	| 'scrollViewport'
	| 'scrollContent'
	| 'item'
	| 'highlight'
	| 'itemIcon'
	| 'itemIconGlyph'
	| 'itemText'
	| 'itemLabel'
	| 'itemDescription'
	| 'itemHintSlot'
	| 'itemHint'
	| 'shortcut'
	| 'shortcutKey'
	| 'indicator'
	| 'check'
	| 'checkPath'
	| 'chevron'
	| 'group'
	| 'groupLabel'
	| 'separator'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element, and for Glaze's ScrollArea, whose `styles` prop takes them
 * (`menuStyleList().scrollViewport`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function menuStyleList(
	options: MenuStyleOptions = {},
): Record<MenuPart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	return {
		content: ordered(
			...onPage,
			popupStyles.presentation,
			popupStyles.inPlace,
			s.surface,
			popupMotionStyles.moderate,
			size,
		),
		scrollArea: ordered(s.scrollRoot),
		scrollViewport: ordered(s.viewport, fade.fade),
		scrollContent: ordered(s.scrollContent),
		item: ordered(s.row),
		highlight: ordered(fluidHoverStyles.highlight, s.highlight),
		itemIcon: ordered(s.rowIcon),
		itemIconGlyph: ordered(s.rowIconGlyph),
		itemText: ordered(s.rowText, options.hinted ? s.rowTextHinted : null),
		itemLabel: ordered(s.rowLabel),
		itemDescription: ordered(s.rowDescription),
		itemHintSlot: ordered(s.rowHintSlot),
		itemHint: ordered(s.rowHint),
		shortcut: ordered(kbdStyles.group, s.rowShortcut),
		shortcutKey: ordered(kbdStyles.cap),
		indicator: ordered(s.indicatorSlot),
		check: ordered(s.check),
		checkPath: ordered(s.checkPath),
		chevron: ordered(s.chevron),
		group: ordered(s.group),
		groupLabel: ordered(s.groupLabel),
		separator: ordered(s.separator),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type MenuPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid menu as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const m = menuStyle(); <MenuContent {...m.content()}><MenuItem
 * {...m.item()}>…`
 *
 * The popup's enter and exit are CSS on UI SDK's `data-starting-style` /
 * `data-ending-style` (the `moderate` spring), Popover's and Select's.
 */
export function menuStyle(
	options?: MenuStyleOptions,
): Record<MenuPart, MenuPartStyle> {
	const list = menuStyleList(options)
	const parts = {} as Record<MenuPart, MenuPartStyle>
	for (const part of Object.keys(list) as MenuPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
