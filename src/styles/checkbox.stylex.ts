import * as stylex from '@stylexjs/stylex'

import { fieldMarker } from './field-parts.stylex'
import { danger } from './status.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Fluid Functionalism checkbox (registry/radix/checkbox-group.tsx) on UI SDK's
// Checkbox (docs/ui-sdk-migration/dom-contract.md#checkbox). The square is UI
// SDK's `<button role="checkbox">`: a 16px (compact 14px) box whose 1.5px
// border turns transparent when checked, leaving the drawn tick to mark the
// state. The tick is UI SDK's `CheckboxIndicator`, mounted while checked or
// mixed: it draws on over `motion.fastDuration` (FF's 0.08s ease-out) as it
// enters and erases over two thirds of `motion.fastExit` (FF's 0.04s ease-in)
// as it leaves; the check and the dash trade places the same way.
//
// A labeled Checkbox (Glaze; FF only ships the group) is one row of the group
// on its own: a `<label>` around the square and the text, whose hover
// highlight is the group's hover layer (`colors.hover`) painted on the row
// itself, and whose keyboard ring is the group's ring (1px focus color, 1px
// outside the row). Checked is not selected: the row takes no selected tint
// (a column of labeled checkboxes, a checkbox tree, would read as selected
// rows); its square's fill and semibold label mark it.
// Without a label the square stands alone: a checked square carries the
// selected tint itself, since there is no row to tint. Beside a label in a
// Field it also lights when the field (or the choice card around it) is
// hovered, except a disabled or invalid one, and a checked box shows its
// border then.
//
// Every state is a selector on UI SDK's attributes (`data-checked`,
// `data-indeterminate`, `data-disabled`, `data-starting-style`,
// `data-ending-style`), ARIA (`aria-invalid`) and pseudo-classes. `stylex.when.*`
// compiles only inline, inside `stylex.create`, so each use is written out.

/** On the row and the square: the label reads both. */
export const checkboxMarker = stylex.defineMarker()
/** On the indicator: its marks read its state. */
export const indicatorMarker = stylex.defineMarker()

const canHover = '@media (hover: hover) and (pointer: fine)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const forced = '@media (forced-colors: active)'
// Checked or mixed: the square shows a mark.
const marked = ':is([data-checked], [data-indeterminate])'
// The row looks at its square (a direct child) for the states it shows.
const rowDisabled = ':has(> [data-slot="checkbox"][data-disabled])'
const rowFocus = ':has(> [data-slot="checkbox"]:focus-visible)'
// Unmarked; lit states for the bare square (not disabled; unchecked and
// invalid keeps its red border); a field hovered around it.
const off = ':not([data-checked], [data-indeterminate])'
const offLit =
	':not([data-checked], [data-indeterminate], [aria-invalid="true"], [data-disabled])'
const onLit = ':is([data-checked], [data-indeterminate]):not([data-disabled])'
const invalidOff =
	':is([aria-invalid="true"]):not([data-checked], [data-indeterminate])'
const fieldHover = ':is([data-slot="field"]:hover *)'
// A choice card (a field label around a whole field) needs no rule of its
// own to light the square: hovering a label matches `:hover` on its labeled
// control (HTML, "Selectors": a label's hover reaches its control).
const inCard = ':is([data-slot="field-label"] > [data-slot="field"] *)'
// A horizontal field with a message: the square aligns to the label's line.
const rowMessage =
	':is([data-orientation="horizontal"]):has(> [data-slot="field-description"], > [data-slot="field-error"])'
const wideMessage =
	':is([data-orientation="responsive"]):has(> [data-slot="field-description"], > [data-slot="field-error"])'
const wide = '@container field-group (min-width: 28rem)'
// The indicator's states its marks read: the check is erased while the
// indicator enters, leaves or is mixed; the dash is drawn only while mixed and
// settled.
const checkHidden =
	':is([data-starting-style], [data-ending-style], [data-indeterminate])'
// The check erasing: as the indicator leaves, or as the box turns mixed.
const checkErasing =
	':is([data-ending-style], [data-indeterminate]):not([data-starting-style])'
const dashShown =
	':is([data-indeterminate]):not([data-starting-style], [data-ending-style])'

// Token reads stay inside functions called in `stylex.create`, so the vars
// module is not kept in the runtime JS.
const radius = () => `min(${size.checkRadius}, ${shape.round})`
// The square's top margin beside a message: centered on the label's line.
const lineInset = () => `calc((${size.bodyLine} - ${size.checkSquare}) / 2)`
// FF's tick erase, 0.04s: two thirds of the `fast` exit tween (0.06s).
const erase = () => `calc(${motion.fastExit} * 2s / 3)`

export const checkboxStyles = stylex.create({
	/** The square: UI SDK's checkbox button, its border and checked fill. */
	square: {
		position: 'relative',
		flexShrink: 0,
		display: 'block',
		boxSizing: 'border-box',
		width: size.checkSquare,
		height: size.checkSquare,
		margin: 0,
		padding: 0,
		borderStyle: 'solid',
		borderWidth: 1.5,
		borderRadius: radius(),
		// Unchecked, it darkens while its row is hovered; checked or mixed, the
		// border clears for the fill. The states are exclusive, so no rule has
		// to outrank another.
		borderColor: {
			default: colors.border,
			[marked]: 'transparent',
			[canHover]: {
				default: colors.border,
				[`${off}:is(:hover > *)`]: colors.borderStrong,
				[marked]: 'transparent',
			},
			[forced]: { default: 'CanvasText', ':is([data-disabled])': 'GrayText' },
		},
		// Branded, a checked box is a solid fill with the tick in its contrast
		// color (Radix's indicator); unset, FF's bare ink tick. On a tint or
		// solid ground it is the ground's ink (`brand.mark`).
		backgroundColor: {
			default: 'transparent',
			[marked]: stylex.firstThatWorks<string>(
				brand.mark,
				brand.primary,
				'transparent',
			),
			[forced]: 'Canvas',
		},
		color: 'inherit',
		font: 'inherit',
		cursor: 'pointer',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the labeled row draws the ring (`row`, `:has(> :focus-visible)`), a group row the group's ring layer, and a bare square its own (`bare`)
		outlineStyle: 'none',
		transitionProperty: 'border-color, background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * No label: the square is the whole control. It rings itself, lights with the
	 * field or the choice card around it, keeps the selected tint while checked,
	 * and keeps its red border while invalid and unchecked.
	 */
	bare: {
		display: 'inline-block',
		verticalAlign: 'middle',
		// Exclusive states: lit (its own hover, or the field or choice card
		// around it hovered) unless disabled, invalid while unchecked.
		borderColor: {
			default: colors.border,
			[marked]: 'transparent',
			[invalidOff]: danger.border,
			[canHover]: {
				default: colors.border,
				[marked]: 'transparent',
				[invalidOff]: danger.border,
				[`${offLit}:hover`]: colors.borderStrong,
				[`${offLit}${fieldHover}`]: colors.borderStrong,
				[`${onLit}:hover`]: colors.borderStrong,
				[`${onLit}${fieldHover}`]: colors.borderStrong,
			},
			[forced]: { default: 'CanvasText', ':is([data-disabled])': 'GrayText' },
		},
		backgroundColor: {
			default: 'transparent',
			[marked]: stylex.firstThatWorks(brand.mark, brand.primary, colors.active),
			[forced]: 'Canvas',
		},
		// Beside a label and a message in a horizontal field, the box centers
		// on the label's first line (2px down a 20px line; 2px on 18 compact).
		marginBlockStart: {
			default: null,
			[stylex.when.ancestor(rowMessage, fieldMarker)]: lineInset(),
			[stylex.when.ancestor(wideMessage, fieldMarker)]: {
				default: null,
				[wide]: lineInset(),
			},
		},
		// In a choice card the card rings instead.
		outlineStyle: {
			default: 'none',
			':focus-visible': { default: 'solid', [inCard]: 'none' },
		},
		outlineWidth: 1,
		outlineOffset: 1,
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		// Disabled dimming is Field's choice-control rule
		// (`choiceControlStyles.dim`, ./choice-card.stylex.ts), composed after.
		cursor: { default: 'pointer', ':is([data-readonly])': 'default' },
	},
	/** UI SDK's indicator: it covers the square and holds both marks. */
	indicator: {
		position: 'absolute',
		inset: 0,
		display: 'block',
		pointerEvents: 'none',
	},
	/** A mark (the tick or the dash), centered on the square. */
	mark: {
		position: 'absolute',
		left: '50%',
		top: '50%',
		translate: '-50% -50%',
		display: 'block',
		width: size.checkMark,
		height: size.checkMark,
		overflow: 'visible',
		color: {
			default: stylex.firstThatWorks(
				brand.markForeground,
				brand.primaryForeground,
				colors.foreground,
			),
			[forced]: 'CanvasText',
		},
	},
	// The path draws along its `pathLength="1"`: offset 0 is drawn, 1 erased.
	// A mark draws on over `fastDuration` (ease-out) and erases over two thirds
	// of `fastExit` (ease-in): each state carries the transition into it.
	checkPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: {
			default: 0,
			[stylex.when.ancestor(checkHidden, indicatorMarker)]: 1,
		},
		transitionProperty: 'stroke-dashoffset',
		transitionDuration: {
			default: motion.fastDuration,
			[stylex.when.ancestor(checkErasing, indicatorMarker)]: erase(),
		},
		transitionTimingFunction: {
			default: 'ease-out',
			[stylex.when.ancestor(checkErasing, indicatorMarker)]: 'ease-in',
		},
	},
	dashPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: {
			default: 1,
			[stylex.when.ancestor(dashShown, indicatorMarker)]: 0,
		},
		transitionProperty: 'stroke-dashoffset',
		transitionDuration: {
			default: erase(),
			[stylex.when.ancestor(dashShown, indicatorMarker)]: motion.fastDuration,
		},
		transitionTimingFunction: {
			default: 'ease-in',
			[stylex.when.ancestor(dashShown, indicatorMarker)]: 'ease-out',
		},
	},
	// The labeled row: FF row geometry, its own hover and checked layers.
	row: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'inline-flex',
		// A floor, not a fixed height: a long label wraps and grows the row
		// (the padding is 12px at 36, 8px at 28, so one line sits on the floor).
		minHeight: size.control,
		paddingBlock: `calc((${size.control} - 12px) / 2)`,
		alignItems: 'center',
		gap: size.gap,
		borderRadius: shape.item,
		paddingInline: size.px,
		cursor: 'pointer',
		userSelect: 'none',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
		// Checked is not selected: the row's fill is the pointer's highlight
		// only. The square's fill and the semibold label mark it checked, so a
		// list of checkboxes (a checkbox tree) never reads as selected rows.
		backgroundColor: {
			default: 'transparent',
			[canHover]: { default: 'transparent', ':hover': colors.hover },
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
		outlineStyle: { default: 'none', [rowFocus]: 'solid' },
		outlineWidth: 1,
		outlineOffset: 1,
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		opacity: { default: null, [rowDisabled]: 0.5 },
		pointerEvents: { default: null, [rowDisabled]: 'none' },
	},
	/**
	 * The label's cell: a ghost of the bold text holds the width, so the text
	 * does not shift when it turns bold. It lights while the row is hovered and
	 * turns bold while the square is checked or mixed.
	 */
	labelCell: {
		display: 'inline-grid',
		minWidth: 0,
		overflowWrap: 'anywhere',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		// The hover branch restates the checked color, so it does not outrank it.
		color: {
			default: colors.mutedForeground,
			[stylex.when.siblingBefore(marked, checkboxMarker)]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[stylex.when.ancestor(':hover', checkboxMarker)]: colors.foreground,
				[stylex.when.siblingBefore(marked, checkboxMarker)]: colors.foreground,
			},
		},
		fontVariationSettings: {
			default: font.normal,
			[stylex.when.siblingBefore(marked, checkboxMarker)]: font.semibold,
		},
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	labelStack: {
		gridColumnStart: 1,
		gridRowStart: 1,
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	labelGhost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	/** A row of a `CheckboxGroup`: the group paints hover, selection and ring. */
	groupRow: {
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		boxSizing: 'border-box',
		minHeight: size.control,
		paddingBlock: `calc((${size.control} - ${size.checkSquare}) / 2)`,
		alignItems: 'center',
		gap: size.gap,
		borderRadius: shape.item,
		paddingInline: size.px,
		cursor: 'pointer',
		userSelect: 'none',
		opacity: { default: null, [rowDisabled]: 0.5 },
		pointerEvents: { default: null, [rowDisabled]: 'none' },
	},
	/** A group row's label lights with the row the group marks active. */
	groupLabelActive: { color: colors.foreground },
	/**
	 * A parent row's label heads its group: semibold and in the foreground
	 * whatever its state (UI SDK's sink, the alerts tile: `.fm-al-parent`).
	 */
	groupLabelParent: {
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	/** A group row's square darkens while its row is the active one. */
	groupSquareActive: {
		borderColor: {
			default: colors.borderStrong,
			[marked]: 'transparent',
		},
	},
})
