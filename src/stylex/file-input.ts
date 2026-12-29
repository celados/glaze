import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { fileInputStyles as s } from '../styles/file-input.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'

// `@celados/glaze/stylex/file-input`: the File Input look, one function per
// part, over UI SDK's file input parts (`@celados/glaze/primitives/
// file-input`). The raw styles are src/styles/file-input.stylex.ts; the
// buttons are Glaze's (`stylex/button`).
//
// The structure the selectors assume (the contract):
//
//   <FileInput {...root()}>                            UI SDK's root
//     <FileInputDropzone {...dropzone()}>
//       <svg {...glyph()} />                           the zone's direct child
//       <span {...title()} /><span {...hint()} />
//       <FileInputTrigger {...trigger()}>Browse files</FileInputTrigger>
//     </FileInputDropzone>
//     <FileInputList {...list()}>                      empty: not shown
//       <FileInputItem {...item()}>{({ file }) => <>
//         <svg {...itemGlyph()} /><span {...name()} /><span {...fileSize()} />
//         <FileInputItemRemove {...remove()}><svg {...removeIcon()} /></…>
//       </>}</FileInputItem>
//     </FileInputList>
//   </FileInput>
//
// - The zone's edge reads UI SDK's `data-drag-accept` and `data-drag-reject`;
//   the glyph turns to ink under the zone's `data-dragging`, so it must be
//   the zone's direct child.

export type FileInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type FileInputPart =
	| 'root'
	| 'dropzone'
	| 'glyph'
	| 'title'
	| 'hint'
	| 'trigger'
	| 'list'
	| 'item'
	| 'itemGlyph'
	| 'name'
	| 'fileSize'
	| 'remove'
	| 'removeIcon'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function fileInputStyleList(
	options: FileInputStyleOptions = {},
): Record<FileInputPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		dropzone: [s.dropzone],
		glyph: [s.glyph],
		title: [s.title],
		hint: [s.hint],
		trigger: [
			...buttonStyleList({ variant: 'secondary', size: 'compact' }).root,
			s.trigger,
		] as StyleXStyles[],
		list: [s.list],
		item: [s.item],
		itemGlyph: [s.itemGlyph],
		name: [s.name],
		fileSize: [s.fileSize],
		remove: buttonStyleList({
			variant: 'ghost',
			iconOnly: true,
			size: 'compact',
		}).root,
		removeIcon: [s.removeIcon],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type FileInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The File Input look as part functions, one per element of the structure
 * above: `const f = fileInputStyle(); <FileInput
 * {...f.root()}><FileInputDropzone {...f.dropzone()}>…`
 */
export function fileInputStyle(
	options?: FileInputStyleOptions,
): Record<FileInputPart, FileInputPartStyle> {
	const list = fileInputStyleList(options)
	const parts = {} as Record<FileInputPart, FileInputPartStyle>
	for (const part of Object.keys(list) as FileInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
