import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { segmentedControlStyles as s } from '../styles/segmented-control.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { toSolid } from './compose'

// `@celados/glaze/stylex/segmented-control`: the SegmentedControl look, one
// function per part. The raw styles are src/styles/segmented-control.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <SegmentedControl {...root()} aria-label="View">   UI SDK's root,
//                                                      `role="radiogroup"`
//     <SegmentedControlIndicator {...indicator()} />   the pill, first
//     <SegmentedControlItem {...item()} value="list">  `data-slot=
//                                                      "segmented-control-item"`
//       <Icon {...glyph()} />                          optional, before the label
//       <span {...label()}>                            the label cell: two copies
//         <span aria-hidden="true" {...labelReserve()}>List</span>
//         <span {...labelText()}>List</span>
//       </span>
//     </SegmentedControlItem>
//   </SegmentedControl>
//
// - States are UI SDK's attributes: `data-checked` and `data-disabled` on an
//   item, `data-orientation` on the root; the glyph and label read their item
//   through `[data-slot="segmented-control-item"]` ancestors.
// - The pill is placed by UI SDK's `--segmented-control-indicator-*`
//   variables, which it only reads, and travels on the `moderate` spring.
// - `labelReserve` is a hidden semibold copy that reserves the checked width.

/**
 * How a horizontal segmented control handles options wider than its container:
 * - `'wrap'`: tightens item inline padding (`size.itemPx`), caps the track at
 *   `100%`, and lets labels wrap onto multiple lines.
 * - `'scroll'`: caps the track at `100%` and scrolls single-line options
 *   horizontally with the platform scrollbar hidden.
 */
export type SegmentedControlOverflow = 'wrap' | 'scroll'

export type SegmentedControlStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * Behavior when options exceed the container width (e.g. phone screens):
	 * `'wrap'` tightens item padding and allows multi-line labels; `'scroll'`
	 * keeps single-line labels and scrolls horizontally without showing the
	 * platform scrollbar. Omitted, labels stay single-line without scrolling.
	 */
	overflow?: SegmentedControlOverflow
}

type SegmentedControlPart =
	| 'root'
	| 'indicator'
	| 'item'
	| 'glyph'
	| 'label'
	| 'labelReserve'
	| 'labelText'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`segmentedControlStyleList(options).item`). The style functions are
 * these lists through `stylex.props`, the app's styles last.
 */
export function segmentedControlStyleList(
	options: SegmentedControlStyleOptions = {},
): Record<SegmentedControlPart, StyleXStyles[]> {
	const wrap = options.overflow === 'wrap'
	const scroll = options.overflow === 'scroll'
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
			wrap ? s.wrapRoot : null,
			scroll ? s.scrollRoot : null,
			scroll ? fade.fadeX : null,
			scroll ? s.fadeSize : null,
		] as StyleXStyles[],
		indicator: [s.indicator] as StyleXStyles[],
		item: [
			touch.target,
			s.item,
			wrap ? s.wrapItem : null,
			scroll ? s.scrollItem : null,
		] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		label: [
			s.labelCell,
			wrap ? s.wrapLabelCell : null,
		] as unknown[] as StyleXStyles[],
		labelReserve: [
			s.stack,
			s.ghost,
			wrap ? s.wrapStack : null,
		] as unknown[] as StyleXStyles[],
		labelText: [
			s.stack,
			wrap ? s.wrapStack : null,
		] as unknown[] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type SegmentedControlPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The SegmentedControl look as part functions, one per element of the structure
 * above: `const sc = segmentedControlStyle(); <SegmentedControl {...sc.root()}
 * aria-label="View"><SegmentedControlIndicator {...sc.indicator()}
 * /><SegmentedControlItem {...sc.item()}
 * value="list">…</SegmentedControlItem></SegmentedControl>`
 */
export function segmentedControlStyle(
	options?: SegmentedControlStyleOptions,
): Record<SegmentedControlPart, SegmentedControlPartStyle> {
	const list = segmentedControlStyleList(options)
	const bound = {} as Record<SegmentedControlPart, SegmentedControlPartStyle>
	for (const part of Object.keys(list) as SegmentedControlPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
