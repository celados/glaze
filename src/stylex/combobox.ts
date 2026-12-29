import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { comboboxStyles as c } from '../styles/combobox.stylex'
import {
	controlFrameStyles as cf,
	frameMarker,
} from '../styles/control-frame.stylex'
import { comboboxMarker } from '../styles/field-markers.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { onPage } from '../styles/ground.stylex'
import { popupMotionStyles, popupStyles } from '../styles/popup.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { selectStyles as s } from '../styles/select.stylex'
import { tagStyles } from '../styles/tag.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/combobox`: the Fluid Functionalism combobox look, one
// function per part, on UI SDK's Combobox (`@celados/glaze/primitives/combobox`)
// and, through `stylex/autocomplete`, its Autocomplete. The raw styles are
// src/styles/combobox.stylex.ts, with the field box of the control frame and
// the popup and rows of the Select.
//
// The structure the selectors assume (the contract):
//
//   <div {...field()}>                               the box and its error text
//     <ControlFrame {...frame()}>                    a single selection: the box
//       <Icon {...icon()} />                         an optional leading glyph
//       <ComboboxInput {...input()} data-frame-control />
//       <ComboboxClear {...clear()}><svg {...actionIcon()} /></ComboboxClear>
//       <ComboboxTrigger {...trigger()}><svg {...chevron()} /></ComboboxTrigger>
//     </ControlFrame>
//     <ComboboxChips render={ControlFrame} {...chips()}>   `multiple`: the box
//       <ComboboxChip {...chip()}><span {...chipText()} />
//         <ComboboxChipRemove {...chipRemove()}><svg {...chipRemoveIcon()} /></…>
//       </ComboboxChip>
//       <ComboboxInput {...inputInChips()} data-frame-control />
//       <span {...chipsActions()}>…clear, trigger</span>   on the first line
//     </ComboboxChips>
//     <span {...error()}>…</span>
//   </div>
//   <ComboboxContent {...content()}>                 the popup
//     <ScrollArea styles={list.scrollArea}> … <ScrollAreaContent styles={list.scrollContent}>
//       <ComboboxEmpty {...empty()} />
//       <ComboboxList {...list()}>
//         <ComboboxItem {...item()}>
//           <ComboboxItemIcon {...itemIcon()}><Icon {...itemIconGlyph()} /></…>
//           <ComboboxItemText {...itemText()}><mark {...mark()} /></ComboboxItemText>
//           <ComboboxItemIndicator keepMounted {...itemIndicator()}>
//             <svg {...check()}><path pathLength="1" {...checkPath()} /></svg>
//           </ComboboxItemIndicator>
//         </ComboboxItem>
//         <ComboboxCreate {...create()}><svg {...createGlyph()} /><span {...itemText()} /></…>
//         <ComboboxGroup {...group()}><ComboboxGroupLabel {...groupLabel()} />…</…>
//         <ComboboxSeparator {...separator()} />
//
// - The box reads the input through `:has(> [data-frame-control])`: the input
//   must be the frame's direct child and carry `data-frame-control` (the
//   control frame's contract: focus ring, invalid, disabled, no hover fill
//   while `aria-expanded="true"`).
// - `chevron` turns while its trigger has `data-open`: it must be the
//   trigger's direct child.
// - A row lights through `data-highlighted` and `data-selected`, and the
//   keyboard draws its ring through `data-modality="keyboard"` on the popup
//   (Select's rows): text, glyph and tick must sit inside the row.
// - `empty` shows only while UI SDK marks it `data-empty` or `data-loading`.
// - The chips box keeps its actions on its first line: `chipsActions` sits at
//   the box's end, out of the flow, and `chips()` reserves its width
//   (`clearable` reserves a second button) so chips wrap under it.
// - `borderless` drops the box's resting ring; it shows under the pointer and
//   while the input has focus, as the bordered ring does.

export type ComboboxStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the box is drawn: `'bordered'` (the default) is framed at rest;
	 * `'borderless'` is invisible at rest and shows its hairline under the
	 * pointer and while focused; `'underline'` draws a 1px bottom rule only that
	 * darkens on `:focus-within`.
	 */
	variant?: ControlVariant
	/**
	 * The chips box reserves room at the end of its lines for the clear button
	 * as well as the chevron (`chipsActions`).
	 */
	clearable?: boolean
}

type ComboboxPart =
	| 'field'
	| 'frame'
	| 'chips'
	| 'icon'
	| 'input'
	| 'inputInChips'
	| 'clear'
	| 'trigger'
	| 'actionIcon'
	| 'chevron'
	| 'chipsActions'
	| 'chip'
	| 'chipText'
	| 'chipRemove'
	| 'chipRemoveIcon'
	| 'error'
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
	| 'mark'
	| 'itemIndicator'
	| 'check'
	| 'checkPath'
	| 'create'
	| 'createGlyph'
	| 'group'
	| 'groupLabel'
	| 'separator'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element, and for Glaze's ScrollArea, whose `styles` prop takes them
 * (`comboboxStyleList().scrollViewport`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function comboboxStyleList(
	options: ComboboxStyleOptions = {},
): Record<ComboboxPart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	const underline = options.variant === 'underline'
	const borderless = options.variant === 'borderless'
	const frame = ordered(
		frameMarker,
		comboboxMarker,
		cf.box,
		underline ? null : c.inset,
		borderless ? cf.boxBorderless : null,
		underline ? cf.boxUnderline : null,
		size,
	)
	const chipsReserve = underline
		? options.clearable
			? c.chipsReserveTwoUnderline
			: c.chipsReserveOneUnderline
		: options.clearable
			? c.chipsReserveTwo
			: c.chipsReserveOne
	return {
		field: ordered(c.field, size),
		frame,
		chips: ordered(...frame, c.chipsBox, chipsReserve),
		icon: ordered(cf.icon),
		input: ordered(cf.bare),
		inputInChips: ordered(cf.bare, c.inputInChips),
		clear: ordered(cf.action),
		trigger: ordered(cf.action),
		actionIcon: ordered(cf.actionIcon),
		chevron: ordered(cf.actionIcon, c.chevron),
		chipsActions: ordered(
			c.chipsActions,
			underline ? c.chipsActionsUnderline : null,
		),
		chip: ordered(tagStyles.chip),
		chipText: ordered(c.chipText),
		chipRemove: ordered(tagStyles.remove, c.chipRemoveLocked),
		chipRemoveIcon: ordered(c.chipRemoveIcon),
		error: ordered(c.errorText, underline ? c.errorTextUnderline : null),
		content: ordered(
			...onPage,
			popupStyles.presentation,
			popupStyles.inPlace,
			s.surface,
			popupMotionStyles.moderate,
			size,
		),
		scrollArea: ordered(s.scrollRoot),
		scrollViewport: ordered(s.viewport, fade.fade, s.fadeSize),
		scrollContent: ordered(s.scrollContent),
		list: ordered(c.list),
		empty: ordered(c.empty),
		highlight: ordered(fluidHoverStyles.highlight, s.highlight),
		item: ordered(s.row),
		itemIcon: ordered(s.rowIcon),
		itemIconGlyph: ordered(s.rowIconGlyph),
		itemText: ordered(s.rowText),
		mark: ordered(c.mark),
		itemIndicator: ordered(s.checkSlot),
		check: ordered(s.check),
		checkPath: ordered(s.checkPath),
		create: ordered(s.row, c.create),
		createGlyph: ordered(c.createGlyph),
		group: ordered(s.group),
		groupLabel: ordered(s.groupLabel),
		separator: ordered(s.separator),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ComboboxPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism combobox look as part functions, one per element of
 * the structure above. Options apply to every part; each part takes extra
 * StyleX styles (or a `stylex.createTheme` theme), which compose after its own
 * and win conflicts:
 *
 * `const look = comboboxStyle({ size: 'sm' }); <ControlFrame
 * {...look.frame()}><ComboboxInput {...look.input()} data-frame-control
 * /></ControlFrame>`
 *
 * The popup's enter and exit are CSS on UI SDK's `data-starting-style` /
 * `data-ending-style` (the `moderate` spring as a tween), as the Select's.
 */
export function comboboxStyle(
	options?: ComboboxStyleOptions,
): Record<ComboboxPart, ComboboxPartStyle> {
	const list = comboboxStyleList(options)
	const parts = {} as Record<ComboboxPart, ComboboxPartStyle>
	for (const part of Object.keys(list) as ComboboxPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
