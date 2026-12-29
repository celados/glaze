import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { selectMarker } from '../styles/field-markers.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { onPage } from '../styles/ground.stylex'
import { popupMotionStyles, popupStyles } from '../styles/popup.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { selectStyles as s } from '../styles/select.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/select`: the Fluid Functionalism Select look, one
// function per part, on UI SDK's Select (`@celados/glaze/primitives/select`).
// The raw styles are src/styles/select.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div {...wrapper()}>                       the trigger and its error text
//     <SelectTrigger {...trigger()}>           UI SDK's `<button role="combobox">`
//       <SelectValueIcon {...valueIcon()} />   or a fixed glyph: <Icon {...icon()} />
//       <SelectValue {...value()} />
//       <svg {...chevron()}>…</svg>
//     </SelectTrigger>
//     <span {...error()}>…</span>
//   </div>
//   <SelectContent {...content()}>             the popup, the listbox
//     <ScrollArea styles={list.scrollArea}>    Glaze's ScrollArea: pass the
//       <ScrollAreaViewport styles={list.scrollViewport}>   lists, not the
//         <ScrollAreaContent styles={list.scrollContent}>   functions
//           <SelectItem {...item()}>
//             <SelectItemIcon {...itemIcon()}><Icon {...itemIconGlyph()} /></SelectItemIcon>
//             <span {...itemText()}><SelectItemText /></span>
//             <SelectItemIndicator keepMounted {...itemIndicator()}>
//               <svg {...check()}><path pathLength="1" {...checkPath()} /></svg>
//             </SelectItemIndicator>
//           </SelectItem>
//           <SelectGroup {...group()}><SelectGroupLabel {...groupLabel()} />…</SelectGroup>
//           <SelectSeparator {...separator()} />
//
// - States are UI SDK's attributes: `data-open`, `data-placeholder`,
//   `data-disabled`, `data-readonly` and `aria-invalid` on the trigger;
//   `data-highlighted`, `data-selected`, `data-disabled` on a row;
//   `data-modality` on the list and `data-presentation` (`popover`, `sheet`) on
//   the popup.
// - `trigger` carries the select marker: the glyphs and the chevron wake on its
//   `:hover` (`stylex.when.ancestor`), so they must sit inside it.
// - A row's text, glyph and tick light through `:is([role="option"]:is(
//   [data-highlighted], [data-selected]) *)`: they must sit inside the row.
// - `framed`: the trigger sits in a control frame (`stylex/control-frame`
//   with `flush`, the trigger marked `data-frame-control`), which draws the box;
//   the trigger fills it.

export type SelectStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the trigger's frame is drawn: `'bordered'` (the default),
	 * `'borderless'` (a toolbar or filter bar), or `'underline'` (editorial
	 * bottom rule only, darkened on focus or while open).
	 */
	variant?: ControlVariant
	/** The trigger fills a control frame, which draws its box (in a Field). */
	framed?: boolean
	/** A square, glyph-only trigger: the value is visually hidden. */
	iconOnly?: boolean
}

type SelectPart =
	| 'wrapper'
	| 'trigger'
	| 'icon'
	| 'valueIcon'
	| 'value'
	| 'chevron'
	| 'error'
	| 'content'
	| 'search'
	| 'searchIcon'
	| 'searchInput'
	| 'list'
	| 'mark'
	| 'empty'
	| 'scrollArea'
	| 'scrollViewport'
	| 'scrollContent'
	| 'highlight'
	| 'item'
	| 'itemIcon'
	| 'itemIconGlyph'
	| 'itemText'
	| 'itemIndicator'
	| 'check'
	| 'checkPath'
	| 'group'
	| 'groupLabel'
	| 'separator'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element, and for Glaze's ScrollArea, whose `styles` prop takes them
 * (`selectStyleList().scrollViewport`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function selectStyleList(
	options: SelectStyleOptions = {},
): Record<SelectPart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	const underline = options.variant === 'underline'
	const variant = options.framed
		? s.framed
		: options.variant === 'borderless'
			? s.borderless
			: underline
				? s.underline
				: s.bordered
	return {
		wrapper: ordered(s.field),
		trigger: ordered(
			selectMarker,
			s.trigger,
			variant,
			options.framed && underline ? s.framedUnderline : null,
			options.iconOnly ? s.iconOnly : null,
			size,
		),
		icon: ordered(s.icon),
		valueIcon: ordered(s.valueIcon),
		value: ordered(s.value, options.iconOnly ? s.visuallyHidden : null),
		chevron: ordered(s.chevron),
		error: ordered(s.errorText, underline ? s.errorTextUnderline : null),
		content: ordered(
			...onPage,
			popupStyles.presentation,
			popupStyles.inPlace,
			s.surface,
			popupMotionStyles.moderate,
			size,
		),
		search: ordered(s.search),
		searchIcon: ordered(s.searchIcon),
		searchInput: ordered(s.searchInput),
		list: ordered(s.list),
		mark: ordered(s.mark),
		empty: ordered(s.empty),
		scrollArea: ordered(s.scrollRoot),
		scrollViewport: ordered(s.viewport, fade.fade, s.fadeSize),
		scrollContent: ordered(s.scrollContent),
		highlight: ordered(fluidHoverStyles.highlight, s.highlight),
		item: ordered(s.row),
		itemIcon: ordered(s.rowIcon),
		itemIconGlyph: ordered(s.rowIconGlyph),
		itemText: ordered(s.rowText),
		itemIndicator: ordered(s.checkSlot),
		check: ordered(s.check),
		checkPath: ordered(s.checkPath),
		group: ordered(s.group),
		groupLabel: ordered(s.groupLabel),
		separator: ordered(s.separator),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type SelectPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism Select look as part functions, one per element of the
 * structure above. Options apply to every part; each part takes extra StyleX
 * styles (or a `stylex.createTheme` theme), which compose after its own and win
 * conflicts:
 *
 * `const look = selectStyle({ size: 'sm' }); <SelectTrigger
 * {...look.trigger()}><SelectValue {...look.value()} /></SelectTrigger>`
 *
 * The popup's enter and exit are CSS on UI SDK's `data-starting-style` /
 * `data-ending-style` (the `moderate` spring as a tween).
 */
export function selectStyle(
	options?: SelectStyleOptions,
): Record<SelectPart, SelectPartStyle> {
	const list = selectStyleList(options)
	const parts = {} as Record<SelectPart, SelectPartStyle>
	for (const part of Object.keys(list) as SelectPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
