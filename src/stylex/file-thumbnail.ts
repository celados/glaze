import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg, StyleProps } from './compose'

import { fileThumbnailStyles as s } from '../styles/file-thumbnail.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/file-thumbnail`: the Fluid Functionalism
// FileThumbnail look, one function per part. The raw styles are
// src/styles/file-thumbnail.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div {...root()}>                     the square, painted hairline
//     <img {...image()} />                a preview: fills the square
//     <div {...center()}>                 or a centered layer holding
//       <div role="status" {...spinner()} />     the pending ring
//     </div>
//     <div role="img" {...glyph()}>       or the document glyph
//       <svg {...svg()}>…</svg>
//     </div>
//   </div>
//
// - Every layer is absolutely positioned in `root`; none reads a sibling.

export type FileThumbnailStyleOptions = {
	/** Side length of the square in px. */
	size: number
	/** Corner radius in px; omitted, the shape's image/control radius. */
	radius?: number
}

type FileThumbnailPart =
	| 'root'
	| 'image'
	| 'center'
	| 'spinner'
	| 'glyph'
	| 'svg'

/** The ordered StyleX styles of each part (`fileThumbnailStyleList(o).root`). */
export function fileThumbnailStyleList(
	options: FileThumbnailStyleOptions,
): Record<FileThumbnailPart, StyleXStyles[]> {
	return {
		root: [
			s.root,
			s.sized(options.size),
			options.radius != null ? s.rounded(options.radius) : null,
		] as StyleXStyles[],
		image: [s.image] as StyleXStyles[],
		center: [s.center] as StyleXStyles[],
		spinner: [s.spinner] as StyleXStyles[],
		glyph: [s.center, s.glyph] as StyleXStyles[],
		svg: [s.svg] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type FileThumbnailPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The FileThumbnail look as part functions, one per element of the structure
 * above: `const t = fileThumbnailStyle({ size: 64 }); <div {...t.root()}><img
 * src={url} {...t.image()} /></div>`.
 */
export function fileThumbnailStyle(
	options: FileThumbnailStyleOptions,
): Record<FileThumbnailPart, FileThumbnailPartStyle> {
	const list = fileThumbnailStyleList(options)
	const bind =
		(part: FileThumbnailPart): FileThumbnailPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		root: bind('root'),
		image: bind('image'),
		center: bind('center'),
		spinner: bind('spinner'),
		glyph: bind('glyph'),
		svg: bind('svg'),
	}
}
