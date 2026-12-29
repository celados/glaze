import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import { skeletonStyles as s } from '../styles/skeleton.stylex'
import { toSolid } from './compose'

// `skeleton()`: the loading placeholder's style function.

/**
 * `block` (default): a rectangle at the small radius (a card, a thumbnail, an
 * icon). `line`: a pill (a line of text). `circle`: round, as wide as it is
 * tall (an avatar).
 */
export type SkeletonShape = 'block' | 'line' | 'circle'

export type SkeletonOptions = {
	shape?: SkeletonShape
	/**
	 * Draw it without the pulse (a placeholder inside one that already pulses).
	 * Under `prefers-reduced-motion: reduce` it never pulses.
	 */
	still?: boolean
}

/**
 * The ordered StyleX styles, for composing this look with another on one
 * element (`skeletonStyleList(options)`). `skeleton()` is this list through
 * `stylex.props`.
 */
export function skeletonStyleList(
	options: SkeletonOptions = {},
	extra: readonly StyleArg[] = [],
): StyleXStyles[] {
	return [
		s.root,
		options.shape === 'line' && s.line,
		options.shape === 'circle' && s.circle,
		options.still && s.still,
		...extra,
	] as StyleXStyles[]
}

/**
 * A loading placeholder as spreadable attributes (`class`, `style`): the hover
 * fill pulsing to half opacity every 2s, still under reduced motion. It carries
 * `data-slot="skeleton"` (and `data-still` when still), the hooks
 * `@celados/glaze/reveal.css` uses to fade a skeleton in and stop its pulse
 * once swapped out. It has no size of its own: give it one with extra StyleX
 * styles, which compose after the recipe and win conflicts, e.g. `<span
 * aria-hidden="true" {...skeleton({ shape: 'line' }, s.title)} />`. Hide
 * placeholders from assistive tech and mark the loading region
 * `aria-busy="true"`.
 */
export const skeleton = (
	options: SkeletonOptions = {},
	...styles: StyleArg[]
) => ({
	'data-slot': 'skeleton' as const,
	'data-still': options.still ? ('' as const) : undefined,
	...toSolid(stylex.props(skeletonStyleList(options, styles))),
})
