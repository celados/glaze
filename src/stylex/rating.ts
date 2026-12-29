import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { ratingStyles as s } from '../styles/rating.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/rating`: the Rating look, one function per part. The
// raw styles are src/styles/rating.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Rating {...root()} aria-label="Rating">    UI SDK's root (`role="radiogroup"`,
//                                               `role="img"` read-only)
//     <RatingItem {...item()} />                rendered once per star, no children
//   </Rating>
//
// - The star is painted on the item's `::before` layer: a gradient to UI
//   SDK's `--rating-fill` (which it only reads) under Lucide's star as a
//   mask. The item's own box is unmasked, so content inside it (UI SDK's
//   radios and their focus ring) is never clipped.
// - States are UI SDK's: `data-disabled`, `data-readonly` on the root and the
//   stars.
// - UI SDK lays its radios over each star (`data-slot="rating-radio"`, one per
//   whole or half score); they take focus and show the browser's ring.

export type RatingStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The fill's accent: a status (`'warning'` for gold), `'gray'` (ink) or an
	 * imported brand bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the fill. */
	highContrast?: boolean
}

type RatingPart = 'root' | 'item'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`ratingStyleList(options).item`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function ratingStyleList(
	options: RatingStyleOptions = {},
): Record<RatingPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
		] as StyleXStyles[],
		// Nested conditions in the star's layer: StyleX's `StyleXStyles` rejects them.
		item: [s.item] as unknown[] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type RatingPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Rating look as part functions, one per element of the structure above:
 * `const r = ratingStyle({ color: 'warning' }); <Rating {...r.root()}
 * aria-label="Rating"><RatingItem {...r.item()} /></Rating>`
 */
export function ratingStyle(
	options?: RatingStyleOptions,
): Record<RatingPart, RatingPartStyle> {
	const list = ratingStyleList(options)
	const bind =
		(part: RatingPart): RatingPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		root: bind('root'),
		item: bind('item'),
	}
}
