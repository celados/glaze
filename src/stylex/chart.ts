import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import { chartStyles as s } from '../styles/chart.stylex'
import { toSolid } from './compose'

/**
 * The ordered StyleX styles of a chart root, for composing this look with
 * another on one element.
 */
export function chartStyleList(): Record<'root', StyleArg[]> {
	return { root: [s.root] }
}

/**
 * The root of a chart as spreadable attributes: the `--chart-*` tokens
 * `@celados/glaze/chart.css` and the chart definitions read. Glaze's charts
 * apply it to their host; a chart composed from the primitives applies it to
 * its own root.
 */
export const chart = (...styles: StyleArg[]) =>
	toSolid(stylex.props(...chartStyleList().root, ...styles))
