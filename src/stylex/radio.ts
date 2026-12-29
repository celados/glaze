import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { fluidListStyles as list } from '../styles/fluid-list.stylex'
import { radioStyles as s } from '../styles/radio.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { badgeStyleList } from './badge'
import { toSolid } from './compose'

// `@celados/glaze/stylex/radio`: the Fluid Functionalism RadioGroup look, one
// function per part. The raw styles are src/styles/radio.stylex.ts and
// src/styles/fluid-list.stylex.ts (the group's layers).
//
// The structure the selectors assume (the contract):
//
//   <RadioGroup {...group()}>                   UI SDK's `role="radiogroup"`
//     <label {...row()} data-fluid-hover-index={i}>
//       <Radio {...radio()} value="email">      UI SDK's `<button role="radio">`,
//                                               `data-slot="radio"`, a direct
//                                               child of the row
//         <RadioIndicator {...indicator()} />   the dot, mounted while checked
//       </Radio>
//       <span {...label()}>                     the label cell: two copies
//         <span aria-hidden="true" {...labelReserve()}>Email</span>
//         <span {...labelText()}>Email</span>
//       </span>
//     </label>
//   </RadioGroup>
//
// - States are UI SDK's attributes: `data-checked`, `data-disabled` on the
//   radio, `data-starting-style` / `data-ending-style` on the indicator. The
//   row and its label read the radio through `:has(> [data-slot="radio"]…)`:
//   the radio must be the row's direct child.
// - The group's hover highlight, selected background and keyboard ring are
//   `attachFluidGroup` (`@celados/glaze/motion/group`) on the group element,
//   with `selection: 'single'`, `keyboard: false` (UI SDK moves the selection)
//   and the classes of `groupHighlight()`, `groupSelected()` and `groupRing()`;
//   its `onActiveChange` row takes `active: true`.

export type RadioVariant = 'row' | 'card'

export type RadioStyleOptions = {
	/**
	 * `row` (default): FF's radio row with a leading circle and dot.
	 * `card`: a bordered choice-card row with content on the start and a
	 * trailing radio circle or keycap/tick chip on the end.
	 */
	variant?: RadioVariant
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent of the dot and the selected tint: a status (`'danger'`,
	 * `'success'`, `'warning'`, `'info'`), `'gray'` (ink) or an imported brand
	 * bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the dot. */
	highContrast?: boolean
	/** The row the group marks active (its pointer or keyboard row). */
	active?: boolean
	/** The row carries a one-line description under the title. */
	hasDescription?: boolean
	/** Choice card uses a trailing keycap/tick chip in place of the radio circle. */
	shortcut?: boolean
}

type RadioPart =
	| 'group'
	| 'groupHighlight'
	| 'groupSelected'
	| 'groupRing'
	| 'row'
	| 'radio'
	| 'indicator'
	| 'body'
	| 'header'
	| 'badge'
	| 'badgeLabel'
	| 'description'
	| 'keycap'
	| 'tick'
	| 'trailingChip'
	| 'trailingKeycap'
	| 'trailingTick'
	| 'label'
	| 'labelReserve'
	| 'labelText'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`radioStyleList(options).row`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function radioStyleList(
	options: RadioStyleOptions = {},
): Record<RadioPart, StyleXStyles[]> {
	const card = options.variant === 'card'
	const chip = card && options.shortcut === true
	const badgeList = badgeStyleList({ color: 'accent', size: 'compact' })
	return {
		group: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			list.group,
			card ? s.groupCard : null,
		] as StyleXStyles[],
		groupHighlight: [list.highlight] as StyleXStyles[],
		groupSelected: [list.selected] as StyleXStyles[],
		groupRing: [list.ring] as StyleXStyles[],
		row: [
			touch.row,
			s.row,
			card ? s.rowCard : options.hasDescription ? s.rowWithDescription : null,
		] as StyleXStyles[],
		radio: [
			chip ? s.radioChip : s.radio,
			!card && options.hasDescription ? s.radioTop : null,
			options.active && s.radioActive,
		] as StyleXStyles[],
		indicator: [chip ? s.indicatorChip : s.indicator] as StyleXStyles[],
		body: [s.body] as StyleXStyles[],
		header: [s.header] as StyleXStyles[],
		badge: badgeList.root,
		badgeLabel: badgeList.label,
		description: [s.description] as StyleXStyles[],
		keycap: [s.keycap] as StyleXStyles[],
		tick: [s.tick] as StyleXStyles[],
		trailingChip: [s.trailingChip] as StyleXStyles[],
		trailingKeycap: [s.keycap, s.trailingKeycap] as StyleXStyles[],
		trailingTick: [s.tick, s.trailingTick] as StyleXStyles[],
		label: [
			s.labelCell,
			card && s.labelCard,
			options.active && s.labelActive,
		] as unknown[] as StyleXStyles[],
		labelReserve: [s.labelStack, s.labelGhost] as unknown[] as StyleXStyles[],
		labelText: [s.labelStack] as unknown[] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type RadioPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The RadioGroup look as part functions, one per element of the structure
 * above. Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts.
 *
 * `const r = radioStyle(); <label {...r.row()} data-fluid-hover-index={0}>
 * <Radio {...r.radio()} value="email"><RadioIndicator {...r.indicator()}
 * /></Radio><span {...r.label()}>…</span></label>`
 */
export function radioStyle(
	options?: RadioStyleOptions,
): Record<RadioPart, RadioPartStyle> {
	const list = radioStyleList(options)
	const bound = {} as Record<RadioPart, RadioPartStyle>
	for (const part of Object.keys(list) as RadioPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
