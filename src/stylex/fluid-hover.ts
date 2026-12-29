import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import { fluidHoverStyles as s } from '../styles/fluid-hover.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/fluid-hover`: the fluid hover's look, for a list you
// own. The raw styles are src/styles/fluid-hover.stylex.ts; the motion is
// `attachFluidHover` (`@celados/glaze/motion/fluid-hover`).
//
// The structure the selectors assume (the contract):
//
//   <ul {...fluidHoverList()}                  positioned: the highlight
//       ref={motion((el) => attachFluidHover(el, {     sits in it
//         highlight: fluidHoverHighlight() }))}>
//     <li {...fluidHoverItem(0)}>Ada</li>      `data-fluid-hover-index`,
//     <li {...fluidHoverItem(1)}>Grace</li>    above the highlight
//   </ul>
//
// - The lit row gets `data-fluid-hover-active` from the motion.

/**
 * An extra argument: a StyleX style, or a theme whose class lands on the
 * element.
 */
export type FluidHoverStyle = StyleArg

/**
 * The ordered StyleX styles of each part (`list`, `item`, `highlight`), for
 * composing this look with another on one element. The style functions below
 * are these lists through `stylex.props`, the app's styles last.
 */
export function fluidHoverStyleList(): Record<
	'list' | 'item' | 'highlight',
	StyleXStyles[]
> {
	return { list: [s.list], item: [s.item], highlight: [s.highlight] }
}

/** The attribute that registers a row, by index, with the nearest fluid hover. */
const fluidHoverIndexAttribute = 'data-fluid-hover-index'

/**
 * The list's own styles: the positioned box the highlight is drawn in. Spread
 * it on the element `attachFluidHover` attaches to; a list that is already
 * positioned does not need it.
 */
export const fluidHoverList = (...styles: FluidHoverStyle[]) =>
	toSolid(stylex.props(...fluidHoverStyleList().list, ...styles))

/**
 * One row of the list: registers it under `index` (the order the rows are in;
 * the highlight glides to the row under the pointer) and lifts it above the
 * highlight. `data-fluid-hover-active` marks the lit row. Rows a table or
 * another part already positions take only `fluidHoverIndex(index)`.
 */
export const fluidHoverItem = (
	index: number,
	...styles: FluidHoverStyle[]
) => ({
	...toSolid(stylex.props(...fluidHoverStyleList().item, ...styles)),
	[fluidHoverIndexAttribute]: index,
})

/**
 * Only the registration of a row, for an element whose own class already
 * positions it above the highlight (a `table()` row).
 */
export const fluidHoverIndex = (index: number) => ({
	[fluidHoverIndexAttribute]: index,
})

/**
 * The highlight's look (fill, radius, under the rows): pass it whole as
 * `attachFluidHover`'s `highlight`, so its class and inline style both land on
 * the highlight. Extra StyleX styles compose after it.
 */
export const fluidHoverHighlight = (...styles: FluidHoverStyle[]) =>
	toSolid(stylex.props(...fluidHoverStyleList().highlight, ...styles))
