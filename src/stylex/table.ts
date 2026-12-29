import type { StyleXStyles } from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'

import { tableStyles as s } from '../styles/table.stylex'
import { sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/table`: the Fluid Functionalism Table look, one
// function per part. The raw styles are src/styles/table.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div {...wrapper()}>                    positioned: the hover highlight
//                                           sits in it, behind the table
//     <table {...root()}>
//       <thead><tr {...headerRow()}><th {...head()}>Name</th></tr></thead>
//       <tbody>
//         <tr data-fluid-hover-index="0" {...row()}><td {...cell()}>Ada</td></tr>
//         <tr><td colspan={n} {...emptyCell()}>  the empty state, in place of
//           <div {...emptyMessage()}>          the body rows
//             <span {...emptyTitle()} /><span {...emptyDescription()} />
//             <div {...emptyAction()} />
//           </div>
//         </td></tr>
//       </tbody>
//     </table>
//   </div>
//
// - `highlight` is a look for the motion (`attachFluidTable` in
//   `@celados/glaze/motion/table`), not an element you render.
// - Row state comes in as options: `lit` (the row under the highlight lifts its
//   text) and `ruleHidden` (the lit row and the one above it drop their rule).

export type TableOptions = {
	/**
	 * Pins the table's rows to one step of the density ladder (default 36px,
	 * compact 28px). Omitted, it follows the surrounding size theme.
	 */
	size?: SizeName
	/** A row: it is under the hover highlight. */
	lit?: boolean
	/** A row: its bottom rule is hidden (it or the row below is lit). */
	ruleHidden?: boolean
	/** The empty state: the height to hold, in body rows. Default 3. */
	emptyRows?: number
}

type TablePart =
	| 'wrapper'
	| 'root'
	| 'highlight'
	| 'headerRow'
	| 'row'
	| 'head'
	| 'cell'
	| 'emptyCell'
	| 'emptyMessage'
	| 'emptyTitle'
	| 'emptyDescription'
	| 'emptyAction'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`tableStyleList(options).row`). `table()` is these lists through
 * `stylex.props`, the app's styles last.
 */
export function tableStyleList(
	options: TableOptions = {},
): Record<TablePart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	const state = [
		options.ruleHidden ? s.rowBorderHidden : null,
		options.lit ? s.rowLit : null,
	]
	return {
		// The positioned box a hover highlight can sit in, behind the table.
		wrapper: [size, s.wrapper] as StyleXStyles[],
		root: [size, s.table] as StyleXStyles[],
		highlight: [s.highlight] as StyleXStyles[],
		// A header row: semibold text, no hover state.
		headerRow: [s.row, s.rowHeader, ...state] as StyleXStyles[],
		// A body row: normal weight.
		row: [s.row, s.rowBody, ...state] as StyleXStyles[],
		head: [s.head] as StyleXStyles[],
		cell: [s.cell] as StyleXStyles[],
		emptyCell: [s.emptyCell] as StyleXStyles[],
		emptyMessage: [
			s.emptyMessage,
			s.emptyRows(options.emptyRows ?? 3),
		] as StyleXStyles[],
		emptyTitle: [s.emptyTitle] as StyleXStyles[],
		emptyDescription: [s.emptyDescription] as StyleXStyles[],
		emptyAction: [s.emptyAction] as StyleXStyles[],
	}
}

/**
 * The Fluid Functionalism Table look as part functions for your own markup.
 * Options apply once to every part; each part returns spreadable attributes
 * (`class`, `style`), and extra StyleX styles or themes compose after the
 * part's own and win conflicts:
 *
 * `const t = table(); <table {...t.root()}><thead><tr {...t.headerRow()}><th
 * {...t.head()}>Name</th></tr></thead><tbody><tr {...t.row()}><td
 * {...t.cell()}>Ada</td></tr></tbody></table>`
 *
 * The fluid hover is `attachFluidTable(wrapper, { highlight:
 * table().highlight() })` on the wrapper, with the lit row passed back as
 * `table({ lit, ruleHidden }).row()`.
 */
export const table = (options?: TableOptions) =>
	bindStyleList(tableStyleList(options))
