import type { StyleXStyles } from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { sizeThemes } from '../styles/theme-names'
import { waterfallStyles as s } from '../styles/waterfall.stylex'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/waterfall`: the Fluid Functionalism waterfall look,
// one function per part, on UI SDK's Waterfall
// (`@celados/glaze/primitives/waterfall`). The raw styles are
// src/styles/waterfall.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Waterfall {...root()}>                          one grid; its columns are
//                                                    `columns` (see options)
//     <WaterfallHeaderRow {...headerRow()}>
//       <WaterfallColumnHeader {...columnHeader()}>Name</WaterfallColumnHeader>
//       <WaterfallColumnHeader {...columnHeaderEnd()}>Size</…>
//       <WaterfallColumnHeader {...columnHeaderTimeline()}>
//         <WaterfallAxis {...axis()}>
//           <WaterfallTick>                           a plain wrapper
//             <span {...tickLine()} />                a hairline through the rows
//             <span {...tickLabel()}>120 ms</span>
//           </WaterfallTick>
//         </WaterfallAxis>
//         <WaterfallMark {...mark()}>
//           <span {...markLine()} /><span {...markLabel()}>Loaded</span>
//         </WaterfallMark>
//       </WaterfallColumnHeader>
//     </WaterfallHeaderRow>
//     <WaterfallRow {...row()}>                       sets --waterfall-level,
//       <WaterfallRowHeader {...rowHeader()}>         --waterfall-start / -size
//         <WaterfallIndicator {...indicator()}><svg {...glyph()} /></WaterfallIndicator>
//         <span {...spacer()} />                      a span without children
//         <span {...label()}>…</span>
//       </WaterfallRowHeader>
//       <WaterfallCell {...cell()}>14 kB</WaterfallCell>
//       <WaterfallBar {...bar()}><span aria-hidden="true" {...pill()} /></WaterfallBar>
//     </WaterfallRow>
//   </Waterfall>
//
// - The tick and mark parts position themselves on the axis from the
//   `--waterfall-tick` / `--waterfall-mark` their UI SDK part sets, so they sit
//   directly in `WaterfallTick` / `WaterfallMark`, whose box is static.
// - The lines run below the header over `rows` rows of the control height:
//   pass the number of rows rendered.
// - Row state is UI SDK's `data-selected`; the indicator turns on its own
//   `data-expanded`; the pill reads `data-selected` on its bar (its parent) and
//   draws the keyboard ring while the bar is `:focus-visible`.
// - Hover is the sliding fluid hover: `attachFluidHover(root, { rows:
//   '[data-slot="waterfall-row"]', highlight: highlight() })`
//   (`@celados/glaze/motion/fluid-hover`). The root is its positioned box and
//   the rows ride above the highlight; only the chosen row fills itself.
// - A row is a grid item on the root's columns through `subgrid`; hide one with
//   `hidden`.

export type WaterfallTone = 'danger' | 'warning' | 'success' | 'info'

export type WaterfallStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** CSS grid track for the name column. Default `minmax(10rem, 18rem)`. */
	nameWidth?: string
	/** How many data columns sit between the name and the timeline. Default 0. */
	columns?: number
	/** How many rows the tick and mark lines cross. Default 0. */
	rows?: number
	/**
	 * Whether the header has marks: tick labels move up so the mark labels sit
	 * on a line of their own below them.
	 */
	marked?: boolean
	/** A status fill for the bar's `pill`; omitted, it is the neutral fill. */
	tone?: WaterfallTone
}

type WaterfallPart =
	| 'root'
	| 'highlight'
	| 'headerRow'
	| 'columnHeader'
	| 'columnHeaderEnd'
	| 'columnHeaderTimeline'
	| 'axis'
	| 'tickLine'
	| 'tickLabel'
	| 'mark'
	| 'markLine'
	| 'markLabel'
	| 'row'
	| 'rowHeader'
	| 'indicator'
	| 'spacer'
	| 'glyph'
	| 'label'
	| 'cell'
	| 'bar'
	| 'pill'

const tones = {
	danger: s.toneDanger,
	warning: s.toneWarning,
	success: s.toneSuccess,
	info: s.toneInfo,
}

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`waterfallStyleList(options).row`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function waterfallStyleList(
	options: WaterfallStyleOptions = {},
): Record<WaterfallPart, StyleXStyles[]> {
	const nameWidth = options.nameWidth ?? 'minmax(10rem, 18rem)'
	const columns = `${nameWidth}${options.columns ? ` repeat(${options.columns}, auto)` : ''} minmax(12rem, 1fr)`
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			fluidHoverStyles.list,
			s.root,
			s.layout(columns, options.rows ?? 0),
		] as StyleXStyles[],
		headerRow: [s.line, s.headerRow] as StyleXStyles[],
		columnHeader: [s.columnHeader] as StyleXStyles[],
		columnHeaderEnd: [s.columnHeader, s.columnHeaderEnd] as StyleXStyles[],
		columnHeaderTimeline: [
			s.columnHeader,
			s.columnHeaderTimeline,
		] as StyleXStyles[],
		highlight: [fluidHoverStyles.highlight] as StyleXStyles[],
		axis: [s.axis] as StyleXStyles[],
		tickLine: [s.tickLine] as StyleXStyles[],
		tickLabel: [
			s.tickLabel,
			options.marked ? s.tickLabelRaised : null,
		] as StyleXStyles[],
		mark: [s.mark] as StyleXStyles[],
		markLine: [s.markLine] as StyleXStyles[],
		markLabel: [s.markLabel] as StyleXStyles[],
		row: [s.line, fluidHoverStyles.item, s.row] as StyleXStyles[],
		rowHeader: [s.rowHeader] as StyleXStyles[],
		indicator: [s.indicator] as StyleXStyles[],
		spacer: [s.spacer] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
		cell: [s.cell] as StyleXStyles[],
		bar: [s.bar] as StyleXStyles[],
		pill: [s.pill, options.tone ? tones[options.tone] : null] as StyleXStyles[],
	}
}

/**
 * The Fluid Functionalism waterfall look as part functions for your own
 * markup; each part takes extra StyleX styles, which compose after its own and
 * win conflicts:
 *
 * `const look = waterfallStyle({ columns: 1, rows: spans.length });
 * <Waterfall {...look.root()}>…<WaterfallRow {...look.row()}>…`
 */
export const waterfallStyle = (options?: WaterfallStyleOptions) =>
	bindStyleList(waterfallStyleList(options))
