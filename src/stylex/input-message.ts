import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	inputMessageStyles as s,
	queuedRowMarker,
	tileMarker,
} from '../styles/input-message.stylex'
import { kbdStyles } from '../styles/kbd.stylex'
import { sizeThemes } from '../styles/theme-names'
import { size } from '../styles/tokens.stylex'
import { buttonStyleList } from './button'
import { toSolid } from './compose'
import { fluidHoverStyleList } from './fluid-hover'
import { tokenInputStyleList } from './token-input'

// `@celados/glaze/stylex/input-message`: the Fluid Functionalism InputMessage
// look, one function per part. The raw styles are
// src/styles/input-message.stylex.ts; the item motion is `attachComposerItems`
// (`@celados/glaze/motion/input-message`).
//
// The structure the selectors assume (the contract):
//
//   <div {...root()} data-edge="drag|focus|hover">  the card (a FileInputDropzone
//                                                  when it takes files)
//     <Collapsible {...region()} open>              files | queue (display: contents)
//       <CollapsiblePanel {...panel()}>             height on --collapsible-panel-height,
//                                                  data-starting-style / data-ending-style
//         <div {...files()}>                        positioned; attachComposerItems
//           <FileInputItem {...tile()} data-item-key>
//             <FileThumbnail styles={tileThumbStyle} />
//             <FileInputItemRemove {...tileRemove()}><svg {...glyph()} /></…>
//         <ul {...queue()}>                         positioned; attachComposerItems
//           <li {...row()} data-item-key>
//             <span {...rowFiles()}><svg {...glyph()} /><span {...count()}>2</span></span>
//             <span {...label()}>text</span>
//             <button {...rowSteer()}><svg {...glyph()} /></button>   steer on, streaming
//             <button {...rowRemove()}><svg {...glyph()} /></button>
//     <div {...field()}>
//       <Textarea {...textarea()} />                 or, with `triggers`, UI SDK's
//       <TokenInputEditor {...tokenEditor()} />      editor, a token as
//         <TokenInputToken {...mention()}><svg {...mentionIcon()} /><span {...mentionText()} /></…>
//       <div {...ghost()}><span {...ghostLine()}><span {...ghostText()} /><kbd {...kbd()} /></span></div>
//     <div {...footer()}>
//       <div {...slot()}>left</div>
//       <div {...slotEnd()}>right <button {...send()}>
//         <span {...sendCell()}>
//           <span {...sendGlyph()} data-shown><svg {...sendIcon()} /></span>
//           <span {...sendGlyph()}><span {...stopSquare()} /></span>
//     <Collapsible {...region()}>                   suggestions
//       <CollapsiblePanel {...panel({ heightOnly, bleed })}>
//         <div {...suggestions()} role="listbox">  the fluid hover's list
//           <div {...suggestion(i)} data-highlighted aria-selected>…
//             <svg {...suggestionIcon()} data-shown />
//
// - `tile` and `row` carry markers: their remove buttons appear on the item's
//   own `:hover` where a pointer can hover (always on touch).
// - `sendGlyph` shows while `data-shown` is set; the leaving one exits first.
// - `suggestion` lights on `data-highlighted`.

export type InputMessageStyleOptions = {
	/** Pins the density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** A press on the card focuses the textarea: the text cursor. */
	clickable?: boolean
	/** The whole composer at 50%, without pointer events. */
	disabled?: boolean
	/** Rows the textarea shows before it grows. @default 1 */
	minRows?: number
	/** Rows the textarea grows to before it scrolls. @default 8 */
	maxRows?: number
}

const rowsHeight = (rows: number) =>
	`calc(${rows} * ${size.composerLeading} + 2 * ${size.composerPad})`

type InputMessagePart =
	| 'root'
	| 'region'
	| 'panel'
	| 'files'
	| 'tile'
	| 'tileThumb'
	| 'tileRemove'
	| 'glyph'
	| 'queue'
	| 'row'
	| 'rowFiles'
	| 'count'
	| 'label'
	| 'rowSteer'
	| 'rowRemove'
	| 'field'
	| 'textarea'
	| 'tokenEditor'
	| 'mention'
	| 'mentionIcon'
	| 'mentionText'
	| 'ghost'
	| 'ghostLine'
	| 'ghostText'
	| 'kbd'
	| 'footer'
	| 'slot'
	| 'slotEnd'
	| 'send'
	| 'sendCell'
	| 'sendGlyph'
	| 'sendIcon'
	| 'stopSquare'
	| 'suggestions'
	| 'highlight'
	| 'suggestion'
	| 'suggestionIcon'
	| 'suggestionHint'
	| 'srOnly'
	| 'hiddenInput'

/** The ordered StyleX styles of each part (`inputMessageStyleList(o).row`). */
export function inputMessageStyleList(
	options: InputMessageStyleOptions = {},
): Record<InputMessagePart, StyleXStyles[]> {
	const hover = fluidHoverStyleList()
	const token = tokenInputStyleList()
	return {
		root: [
			s.root,
			options.size ? sizeThemes[options.size] : null,
			options.clickable && !options.disabled ? s.clickable : null,
			options.disabled ? s.disabled : null,
		] as StyleXStyles[],
		region: [s.region],
		panel: [s.panel],
		files: [s.files],
		tile: [tileMarker, s.tile] as StyleXStyles[],
		tileThumb: [s.tileThumb],
		tileRemove: [s.tileRemove],
		glyph: [s.glyph],
		queue: [s.queue],
		row: [queuedRowMarker, s.row] as StyleXStyles[],
		rowFiles: [s.rowFiles],
		count: [s.count],
		label: [s.label],
		rowSteer: [s.rowRemove],
		rowRemove: [s.rowRemove],
		field: [s.field],
		textarea: [
			s.textarea,
			s.rows(
				rowsHeight(options.minRows ?? 1),
				rowsHeight(options.maxRows ?? 8),
			),
		] as StyleXStyles[],
		tokenEditor: [
			s.textarea,
			s.tokenEditor,
			s.rows(
				rowsHeight(options.minRows ?? 1),
				rowsHeight(options.maxRows ?? 8),
			),
		] as StyleXStyles[],
		mention: [...token.token, s.mention] as StyleXStyles[],
		mentionIcon: [...token.tokenIcon, s.mentionIcon] as StyleXStyles[],
		mentionText: token.tokenText,
		ghost: [s.ghost],
		ghostLine: [s.ghostLine],
		ghostText: [s.ghostText],
		kbd: [kbdStyles.cap, s.kbdNudge],
		footer: [s.footer],
		slot: [s.slot],
		slotEnd: [s.slot, s.slotEnd],
		send: [
			...buttonStyleList({ variant: 'primary', iconOnly: true }).root,
			s.send,
		] as StyleXStyles[],
		sendCell: [s.sendCell],
		sendGlyph: [s.sendGlyph],
		sendIcon: [s.sendIcon],
		stopSquare: [s.stopSquare],
		suggestions: [...hover.list, s.suggestions],
		highlight: [...hover.highlight, s.highlight],
		suggestion: [...hover.item, s.suggestion],
		suggestionIcon: [s.suggestionIcon],
		suggestionHint: [s.suggestionIcon, s.suggestionHint],
		srOnly: [s.srOnly],
		hiddenInput: [s.hiddenInput],
	}
}

/** The suggestions panel's extras: the full-width bleed, the height-only exit. */
export const inputMessageSuggestionsPanel: StyleXStyles[] = [
	s.panelHeightOnly,
	s.regionBleed,
]

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type InputMessagePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The InputMessage look as part functions, one per element of the structure
 * above: `const m = inputMessageStyle(); <div {...m.root()}>…</div>`.
 */
export function inputMessageStyle(
	options: InputMessageStyleOptions = {},
): Record<InputMessagePart, InputMessagePartStyle> {
	const list = inputMessageStyleList(options)
	const bound = {} as Record<InputMessagePart, InputMessagePartStyle>
	for (const name of Object.keys(list) as InputMessagePart[])
		bound[name] = (...styles) => toSolid(stylex.props(...list[name], ...styles))
	return bound
}

/** The tile thumbnail's StyleX style, for `FileThumbnail`'s `styles`. */
export const inputMessageTileThumb: StyleXStyles = s.tileThumb
