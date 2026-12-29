import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { sizeThemes } from '../styles/theme-names'
import { thinkingIndicatorStyles as s } from '../styles/thinking-indicator.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/thinking-indicator`: the Fluid Functionalism
// ThinkingIndicator look, one function per part. The raw styles are
// src/styles/thinking-indicator.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div role="status" {...root()}>
//     <span {...srOnly()}>Thinking…</span>      the one announcement
//     <svg aria-hidden="true" {...glyph()}>     the morphing glyph
//       <path d={thinkingCircleA} />            (`attachThinkingGlyph`)
//     </svg>
//     <span aria-hidden="true" {...words()}>    one grid cell, clipped
//       <span {...measure()}>Moonwalking</span> the longest word, invisible:
//                                               reserves the width
//       <span {...stage()} />                   `attachThinkingWords` writes
//                                               the words (`word()`'s class)
//     </span>
//   </div>
//
// - `measure`, `stage` and every word share the words box's single grid cell.

export type ThinkingIndicatorStyleOptions = {
	/** Pins the density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type ThinkingIndicatorPart =
	| 'root'
	| 'srOnly'
	| 'glyph'
	| 'words'
	| 'measure'
	| 'stage'
	| 'word'

/** The ordered StyleX styles of each part. */
export function thinkingIndicatorStyleList(
	options: ThinkingIndicatorStyleOptions = {},
): Record<ThinkingIndicatorPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		srOnly: [s.srOnly] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		words: [s.words] as StyleXStyles[],
		measure: [s.cell, s.measure] as StyleXStyles[],
		stage: [s.stage] as unknown as StyleXStyles[],
		word: [s.cell, s.word] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ThinkingIndicatorPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The ThinkingIndicator look as part functions, one per element of the
 * structure above. The motion is `@celados/glaze/motion/thinking-indicator`:
 * `attachThinkingGlyph(path)` and `attachThinkingWords(stage, { words, word:
 * t.word() })`.
 */
export function thinkingIndicatorStyle(
	options?: ThinkingIndicatorStyleOptions,
): Record<ThinkingIndicatorPart, ThinkingIndicatorPartStyle> {
	const list = thinkingIndicatorStyleList(options)
	const bind =
		(part: ThinkingIndicatorPart): ThinkingIndicatorPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		root: bind('root'),
		srOnly: bind('srOnly'),
		glyph: bind('glyph'),
		words: bind('words'),
		measure: bind('measure'),
		stage: bind('stage'),
		word: bind('word'),
	}
}
