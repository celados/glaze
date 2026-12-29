import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import { aspectRatioStyles as s } from '../styles/aspect-ratio.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/aspect-ratio`: a frame of a fixed ratio and the
// layers inside it. The ratio change glides with `attachAspectRatioMotion`
// (`@celados/glaze/motion/aspect-ratio`), which reads the frame's
// `data-aspect-ratio`: `<div ref={motion(attachAspectRatioMotion)}
// {...aspectRatio({ ratio })}>`.

export type AspectRatioFit = 'cover' | 'contain' | 'fill' | 'none'

export type AspectRatioOptions = {
	/** Width divided by height, e.g. `16 / 9`. Must be finite and positive. */
	ratio: number
	/**
	 * `object-fit` for a frame that is itself an `<img>`, `<video>` or
	 * `<canvas>`. Default `cover`. Children use `aspectRatioFill({ fit })`.
	 */
	fit?: AspectRatioFit
}

export type AspectRatioFillOptions = {
	/** `object-fit` of the layer; default `cover` (beUI's crop). */
	fit?: AspectRatioFit
}

/**
 * An extra argument: a StyleX style, or a theme whose class lands on the
 * element.
 */
export type AspectRatioStyle = StyleArg

/**
 * The attribute `attachAspectRatioMotion` reads to learn the frame's target
 * ratio.
 */
export const aspectRatioAttribute = 'data-aspect-ratio'

function assertRatio(ratio: number) {
	if (!Number.isFinite(ratio) || ratio <= 0)
		throw new RangeError(
			'aspectRatio: ratio must be a finite, positive number.',
		)
	return ratio
}

/**
 * The ordered StyleX styles, for composing this look with another on one
 * element (`aspectRatioStyleList({ ratio })`). `aspectRatio()` is this list
 * through `stylex.props`.
 */
export function aspectRatioStyleList(
	options: AspectRatioOptions,
	extra: readonly AspectRatioStyle[] = [],
): StyleXStyles[] {
	return [
		s.frame,
		s[options.fit ?? 'cover'],
		s.ratio(assertRatio(options.ratio)),
		...extra,
	] as StyleXStyles[]
}

/** The ordered StyleX styles of a fill layer (`aspectRatioFill()`). */
export function aspectRatioFillStyleList(
	options: AspectRatioFillOptions = {},
	extra: readonly AspectRatioStyle[] = [],
): StyleXStyles[] {
	return [s.layer, s[options.fit ?? 'cover'], ...extra] as StyleXStyles[]
}

/**
 * BeUI's AspectRatio as spreadable attributes (`class`, `style`) for any
 * element: `<div {...aspectRatio({ ratio: 16 / 9 })}><img
 * {...aspectRatioFill()} src={src} alt="" /></div>`. The frame is full width,
 * clipped and as tall as its ratio says; any positive ratio works. On an
 * `<img>`, `<video>` or `<canvas>` the frame itself takes `fit` (default
 * `cover`). Extra StyleX styles compose after the recipe, so they win conflicts
 * (corners, background).
 *
 * Pair with `attachAspectRatioMotion` (`@celados/glaze/motion/aspect-ratio`) to
 * morph ratio changes. A later `class` replaces the recipe's: compose styles
 * instead.
 */
export const aspectRatio = (
	options: AspectRatioOptions,
	...styles: AspectRatioStyle[]
) => ({
	...toSolid(stylex.props(aspectRatioStyleList(options, styles))),
	[aspectRatioAttribute]: options.ratio,
})

/**
 * A layer that fills the frame (absolutely, edge to edge): an `<img>`,
 * `<video>` or any content to center or pad. `fit` is its `object-fit`, default
 * `cover`.
 */
export const aspectRatioFill = (
	options?: AspectRatioFillOptions,
	...styles: AspectRatioStyle[]
) => toSolid(stylex.props(aspectRatioFillStyleList(options, styles)))
