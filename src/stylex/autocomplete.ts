import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { ComboboxStyleOptions } from './combobox'
import type { StyleArg, StyleProps } from './compose'

import {
	autocompleteRowMarker,
	autocompleteStyles as a,
} from '../styles/autocomplete.stylex'
import { comboboxStyleList } from './combobox'
import { toSolid } from './compose'

// `@celados/glaze/stylex/autocomplete`: the Fluid Functionalism autocomplete
// look, one function per part, on UI SDK's Autocomplete
// (`@celados/glaze/primitives/autocomplete`). It is the combobox's look
// (`stylex/combobox`) without what a chosen value needs (chips, ticks, the
// create row): an autocomplete's value is its text.
//
// The structure the selectors assume (the contract):
//
//   <div {...field()}>
//     <ControlFrame {...frame()}>                   the box
//       <span {...iconSlot()}>                      an optional leading glyph,
//         <Icon {...icon()} />                      and the loading glyph in
//         <Spinner styles={spinner} />              its cell (`loading`)
//       </span>
//       <AutocompleteInput {...input()} data-frame-control />
//       <span {...keySlot()}><svg {...downHint()} /></span>   ↓ into the list
//       <Spinner styles={trailingSpinner} />        no glyph: a trailing one
//       <AutocompleteClear {...clear()}><svg {...actionIcon()} /></AutocompleteClear>
//       <AutocompleteTrigger {...trigger()}><svg {...chevron()} /></AutocompleteTrigger>
//     </ControlFrame>
//     <span {...error()}>…</span>
//   </div>
//   <AutocompleteContent {...content()}>            the popup
//     <ScrollArea styles={list.scrollArea}> … <ScrollAreaContent styles={list.scrollContent}>
//       <AutocompleteEmpty {...empty()} />
//       <AutocompleteList {...list()}>
//         <AutocompleteItem {...item()}>
//           <AutocompleteItemIcon {...itemIcon()}><Icon {...itemIconGlyph()} /></…>
//           <AutocompleteItemText {...itemText()}><mark {...mark()} /></…>
//           <span {...itemKey()} aria-hidden="true"><svg {...enterHint()} /></span>
//         </AutocompleteItem>
//         <AutocompleteGroup {...group()}><AutocompleteGroupLabel {...groupLabel()} />…</…>
//         <AutocompleteSeparator {...separator()} />
//
// The selectors' assumptions are the combobox's: the input is the frame's
// direct child with `data-frame-control`, the chevron the trigger's direct
// child, a row's parts inside the row, `data-modality` on the popup. The ↓
// reads UI SDK's `aria-expanded` and `aria-activedescendant` on that input;
// the ↵ the row's `data-highlighted`. The list's hover and highlight are one
// fill (`highlight()`): `attachFluidHover(scrollContent, { rows:
// '[role="option"]', follow: 'data-highlighted', highlight: highlight() })`
// from `@celados/glaze/motion/fluid-hover`.

export type AutocompleteStyleOptions = ComboboxStyleOptions & {
	/**
	 * Results are loading (UI SDK's `status="loading"`): the leading glyph
	 * gives way to the loading glyph after a beat (`icon`, `spinner`).
	 */
	loading?: boolean
}

type AutocompletePart =
	| 'field'
	| 'frame'
	| 'iconSlot'
	| 'icon'
	| 'spinner'
	| 'trailingSpinner'
	| 'keySlot'
	| 'downHint'
	| 'input'
	| 'clear'
	| 'trigger'
	| 'actionIcon'
	| 'chevron'
	| 'error'
	| 'content'
	| 'scrollArea'
	| 'scrollViewport'
	| 'scrollContent'
	| 'list'
	| 'empty'
	| 'highlight'
	| 'item'
	| 'itemKey'
	| 'enterHint'
	| 'itemIcon'
	| 'itemIconGlyph'
	| 'itemText'
	| 'mark'
	| 'group'
	| 'groupLabel'
	| 'separator'

const parts: AutocompletePart[] = [
	'field',
	'frame',
	'iconSlot',
	'icon',
	'spinner',
	'trailingSpinner',
	'keySlot',
	'downHint',
	'input',
	'clear',
	'trigger',
	'actionIcon',
	'chevron',
	'error',
	'content',
	'scrollArea',
	'scrollViewport',
	'scrollContent',
	'list',
	'empty',
	'highlight',
	'item',
	'itemKey',
	'enterHint',
	'itemIcon',
	'itemIconGlyph',
	'itemText',
	'mark',
	'group',
	'groupLabel',
	'separator',
]

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element and for Glaze's ScrollArea
 * (`autocompleteStyleList().scrollViewport`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function autocompleteStyleList(
	options: AutocompleteStyleOptions = {},
): Record<AutocompletePart, StyleXStyles[]> {
	const all = comboboxStyleList(options) as Partial<
		Record<AutocompletePart, StyleXStyles[]>
	>
	const loading = options.loading === true
	const own: Partial<Record<AutocompletePart, StyleXStyles[]>> = {
		frame: [
			...(all.frame ?? []),
			options.variant === 'underline' ? null : a.inset,
		] as StyleXStyles[],
		iconSlot: [a.iconSlot],
		icon: [
			...(all.icon ?? []),
			a.iconCell,
			a.fade,
			loading ? a.waiting : null,
		] as StyleXStyles[],
		spinner: [
			a.iconCell,
			a.spinner,
			a.fade,
			loading ? a.shown : a.hidden,
		] as StyleXStyles[],
		trailingSpinner: [a.spinner],
		keySlot: [a.keySlot],
		downHint: [a.keyGlyph, a.downHint],
		item: [...(all.item ?? []), autocompleteRowMarker] as StyleXStyles[],
		itemKey: [a.keySlot, a.rowKeySlot],
		enterHint: [a.keyGlyph, a.enterHint],
	}
	const list = {} as Record<AutocompletePart, StyleXStyles[]>
	for (const part of parts) list[part] = own[part] ?? all[part] ?? []
	return list
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type AutocompletePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism autocomplete look as part functions, one per element
 * of the structure above; each part takes extra StyleX styles, which compose
 * after its own and win conflicts:
 *
 * `const look = autocompleteStyle(); <ControlFrame {...look.frame()}>
 * <AutocompleteInput {...look.input()} data-frame-control /></ControlFrame>`
 */
export function autocompleteStyle(
	options?: AutocompleteStyleOptions,
): Record<AutocompletePart, AutocompletePartStyle> {
	const list = autocompleteStyleList(options)
	const bound = {} as Record<AutocompletePart, AutocompletePartStyle>
	for (const part of parts)
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
