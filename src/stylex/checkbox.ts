import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	checkboxMarker,
	checkboxStyles as s,
	indicatorMarker,
} from '../styles/checkbox.stylex'
import { choiceControlStyles as choice } from '../styles/choice-card.stylex'
import { colorStyles } from '../styles/color'
import { fluidListStyles as list } from '../styles/fluid-list.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { toSolid } from './compose'

// `@celados/glaze/stylex/checkbox`: the Fluid Functionalism checkbox look (the
// square, its self-drawing tick, the labeled row and the group's rows), one
// function per part. The raw styles are src/styles/checkbox.stylex.ts and
// src/styles/fluid-list.stylex.ts (the group's layers).
//
// The structure the selectors assume (the contract):
//
//   <label {...row()}>                          the labeled row: hovered,
//     <Checkbox {...square()}>                  tinted while checked; UI SDK's
//                                               `<button role="checkbox">`,
//                                               `data-slot="checkbox"`, a
//                                               direct child of the row
//       <CheckboxIndicator {...indicator()}>    mounted while checked or mixed
//         <svg data-mark="check" viewBox="0 0 24 24" aria-hidden="true" {...mark()}>
//           <path d="M6 12L10 16L18 8" pathLength="1" {...checkPath()} />
//         </svg>
//         <svg data-mark="indeterminate" viewBox="0 0 24 24" aria-hidden="true" {...mark()}>
//           <path d="M7 12H17" pathLength="1" {...dashPath()} />
//         </svg>
//       </CheckboxIndicator>
//     </Checkbox>
//     <span {...label()}>                       the label cell: two copies
//       <span aria-hidden="true" {...labelReserve()}>Email</span>
//       <span {...labelText()}>Email</span>
//     </span>
//   </label>
//
// A group: `group()` on UI SDK's `CheckboxGroup`, each row a
// `<label {...groupRow()} data-fluid-hover-index={i}>` around a
// `<Checkbox {...groupSquare()}>` (the same marks) and the label cell with
// `groupLabel()` in place of `label()`. The group's hover highlight, merged
// selected backgrounds and focus ring are `attachFluidGroup` (in
// `@celados/glaze/motion/group`) on the group element, given the classes of
// `groupHighlight()`, `groupSelected()` and `groupRing()`; its
// `onActiveChange` row takes `active: true`.
//
// - States are UI SDK's attributes on the square: `data-checked`,
//   `data-indeterminate`, `data-disabled`, `data-readonly`, plus
//   `aria-invalid`; on the indicator `data-starting-style` and
//   `data-ending-style`, which draw and erase the marks.
// - The row reads its square with `:has(> [data-slot="checkbox"]…)`: the
//   square must be its direct child. The row and the square carry the
//   checkbox marker (the label lights with either); the indicator carries the
//   indicator marker, so the paths sit inside it, `pathLength="1"`.
// - `labelReserve` is a hidden semibold copy that reserves the checked width,
//   so checking does not move the row. Keep it `aria-hidden`.
// - Without a row, pass `bare: true` and use `square` and the marks: the square
//   is then the frame (theme and touch area), lights with a hovered `Field` or
//   choice card around it and carries the checked tint itself. Name it with
//   `aria-label` or the field.

export type CheckboxStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
	/**
	 * The square stands alone, without a `row`: it takes the theme, the touch
	 * area and the field's hover.
	 */
	bare?: boolean
	/**
	 * A group row the group marks active (its pointer or keyboard row): the
	 * `groupSquare` darkens and the `groupLabel` lights.
	 */
	active?: boolean
	/**
	 * A group's parent row (UI SDK's `parent` checkbox): its `groupLabel` heads
	 * the group, semibold and in the foreground in every state.
	 */
	parent?: boolean
}

type CheckboxPart =
	| 'row'
	| 'square'
	| 'indicator'
	| 'mark'
	| 'checkPath'
	| 'dashPath'
	| 'label'
	| 'labelReserve'
	| 'labelText'
	| 'group'
	| 'groupHighlight'
	| 'groupSelected'
	| 'groupRing'
	| 'groupRow'
	| 'groupSquare'
	| 'groupLabel'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`checkboxStyleList(options).square`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function checkboxStyleList(
	options: CheckboxStyleOptions = {},
): Record<CheckboxPart, StyleXStyles[]> {
	const theme = [
		options.size ? sizeThemes[options.size] : null,
		...colorStyles(options.color, options.highContrast),
	]
	return {
		row: [checkboxMarker, ...theme, touch.target, s.row] as StyleXStyles[],
		square: (options.bare
			? [checkboxMarker, ...theme, touch.target, s.square, s.bare, choice.dim]
			: [checkboxMarker, s.square]) as StyleXStyles[],
		indicator: [indicatorMarker, s.indicator] as StyleXStyles[],
		mark: [s.mark] as StyleXStyles[],
		checkPath: [s.checkPath] as unknown[] as StyleXStyles[],
		dashPath: [s.dashPath] as unknown[] as StyleXStyles[],
		label: [s.labelCell] as unknown[] as StyleXStyles[],
		labelReserve: [s.labelStack, s.labelGhost] as unknown[] as StyleXStyles[],
		labelText: [s.labelStack] as unknown[] as StyleXStyles[],
		group: [...theme, list.group] as StyleXStyles[],
		groupHighlight: [list.highlight] as StyleXStyles[],
		groupSelected: [list.selected] as StyleXStyles[],
		groupRing: [list.ring] as StyleXStyles[],
		groupRow: [touch.row, s.groupRow] as StyleXStyles[],
		groupSquare: [
			checkboxMarker,
			s.square,
			options.active && s.groupSquareActive,
		] as StyleXStyles[],
		groupLabel: [
			s.labelCell,
			options.active && s.groupLabelActive,
			options.parent && s.groupLabelParent,
		] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type CheckboxPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The checkbox look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const c = checkboxStyle(); <label {...c.row()}><Checkbox
 * {...c.square()}><CheckboxIndicator {...c.indicator()}>…marks…
 * </CheckboxIndicator></Checkbox><span {...c.label()}>…</span></label>`
 *
 * The tick's draw and erase are CSS on UI SDK's presence attributes; only a
 * group's travelling layers are `attachFluidGroup`.
 */
export function checkboxStyle(
	options?: CheckboxStyleOptions,
): Record<CheckboxPart, CheckboxPartStyle> {
	const list = checkboxStyleList(options)
	const bound = {} as Record<CheckboxPart, CheckboxPartStyle>
	for (const part of Object.keys(list) as CheckboxPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
