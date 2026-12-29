import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { spinnerStyles as s } from '../styles/spinner.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/spinner`: the Fluid Functionalism loading glyph (the
// Button's loading state on its own), one function per part. The raw styles
// are src/styles/spinner.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <span {...root()} role="status" aria-label="Loading">   the glyph box
//     <svg viewBox="0 0 16 16" fill="none" {...glyph()}>
//       <g {...turn()}>                                      the lap
//         <circle cx="8" cy="8" r="6.25" transform="rotate(-90 8 8)"
//                 stroke="currentColor" stroke-width="1.5"
//                 stroke-linecap="round" pathLength="100" {...path()} />
//       </g>                                                 the arcs breathe
//     </svg>
//   </span>
//
// - The circle must declare `pathLength="100"`: the dash keyframes are in
//   hundredths of it. It inherits the text color.

export type SpinnerStyleOptions = {
	/** Glyph box in px. Omitted, the density theme's control height. */
	size?: number
	/** Pins the density step that sizes the box when `size` is omitted. */
	density?: SizeName
}

type SpinnerPart = 'root' | 'glyph' | 'turn' | 'path'

/** The ordered StyleX styles of each part (`spinnerStyleList(options).root`). */
export function spinnerStyleList(
	options: SpinnerStyleOptions = {},
): Record<SpinnerPart, StyleXStyles[]> {
	return {
		root: [
			s.root,
			options.density ? sizeThemes[options.density] : null,
			options.size !== undefined ? s.sized(options.size) : null,
		] as StyleXStyles[],
		glyph: [
			s.glyph,
			options.size !== undefined ? s.glyphFill : null,
		] as StyleXStyles[],
		turn: [s.turn] as StyleXStyles[],
		path: [s.path] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type SpinnerPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The spinner look as part functions, one per element of the structure above:
 * `const sp = spinnerStyle({ size: 16 }); <span {...sp.root()}><svg
 * {...sp.glyph()}><g {...sp.turn()}><circle {...sp.path()} /></g></svg></span>`.
 */
export function spinnerStyle(
	options?: SpinnerStyleOptions,
): Record<SpinnerPart, SpinnerPartStyle> {
	const list = spinnerStyleList(options)
	const bind =
		(part: SpinnerPart): SpinnerPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		root: bind('root'),
		glyph: bind('glyph'),
		turn: bind('turn'),
		path: bind('path'),
	}
}
