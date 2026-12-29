import * as stylex from '@stylexjs/stylex'

import { danger, success, warning } from './status.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Calendar on UI SDK's Calendar (docs/ui-sdk-migration/dom-contract.md#calendar),
// shared by the Date Picker's popup. Fluid Functionalism's calendar: a month
// grid of day buttons the control height square, a header with the month and
// quiet chevrons, weekday initials muted. The selected day (a single date, or
// a range's ends) is the brand's solid fill (`brand.primary`, else ink); a
// range's middle and its proposal under the pointer or focus are FF's neutral
// tints (`colors.active`, `colors.hover`) painted as one band across the cells; today is
// bold; days outside the month are muted; an unavailable day is struck
// through.
//
// UI SDK's day is the `<td role="gridcell">` that takes focus: it carries the
// focus ring and the day marker. Glaze's band `<span>` (the range) and mark
// `<span>` (the round fill and the number) inside it read its state, so
// nothing that clips or covers sits on the focused element. Every state is a
// selector on UI SDK's attributes (`data-selected`, `data-today`,
// `data-outside`, `data-unavailable`, `data-disabled`, `data-range-start`,
// `data-range-middle`, `data-range-end`, `data-preview`) and Glaze's day
// marker.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
// Not `:dir(rtl)`: Lightning CSS lowers it to `:lang()`.
const rtl = ':is([dir="rtl"] *)'
const start = ':is([data-range-start]):not([data-range-end])'
const end = ':is([data-range-end]):not([data-range-start])'
const middle = ':is([data-range-middle])'
const preview = ':is([data-preview])'
const ended = ':is([data-range-start], [data-range-end])'

// Token reads stay inside functions called in `stylex.create`.
const solid = () => stylex.firstThatWorks(brand.primary, colors.foreground)
const onSolid = () =>
	stylex.firstThatWorks(brand.primaryForeground, colors.background)
const band = () => colors.active
const proposal = () => colors.hover

/** The day cell: its mark reads the day's state through it. */
export const dayMarker = stylex.defineMarker()

export const calendarStyles = stylex.create({
	/** UI SDK's root: the header above the months. */
	root: {
		display: 'inline-flex',
		flexDirection: 'column',
		gap: size.gap,
		fontFamily: font.sans,
		color: colors.foreground,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	/** The header row: Previous, the heading, Next. */
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: size.gap,
	},
	heading: {
		margin: 0,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontWeight: 'inherit',
		fontVariationSettings: font.semibold,
		textAlign: 'center',
		flexGrow: 1,
	},
	/** The chevrons follow the reading direction. */
	navIcon: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		scale: { default: null, [rtl]: '-1 1' },
	},
	/** The months side by side, wrapping under each other when narrow. */
	months: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'flex-start',
		gap: 24,
	},
	/**
	 * `orientation="vertical"`: the months stacked, one under the other, under
	 * the first month's weekday row, pinned to the top (FF's stacked months).
	 */
	monthsStacked: {
		position: 'relative',
		flexDirection: 'column',
		flexWrap: 'nowrap',
		gap: 8,
		paddingBlockStart: size.control,
	},
	pinnedWeekdays: { position: 'absolute', insetBlockStart: 0 },
	/**
	 * Several months: the header rides over the first caption row, the
	 * chevrons at its ends (or both at the end, stacked); each month carries its
	 * own caption. The `h2` stays for screen readers, visually hidden.
	 */
	rootSeveral: { position: 'relative' },
	headerOver: {
		position: 'absolute',
		insetBlockStart: 0,
		insetInline: 0,
		height: size.control,
		pointerEvents: 'none',
	},
	headerOverStacked: {
		justifyContent: 'flex-end',
		insetBlockStart: size.control,
	},
	navOver: { pointerEvents: 'auto' },
	visuallyHidden: {
		position: 'absolute',
		width: 1,
		height: 1,
		margin: -1,
		padding: 0,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
		flexGrow: 0,
	},
	/** One month: its caption over its grid. */
	month: { display: 'flex', flexDirection: 'column', gap: size.gap },
	/** A month's name: centered side by side, at the start when stacked. */
	caption: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		height: size.control,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	captionStart: { justifyContent: 'flex-start', paddingInlineStart: 8 },
	/** Stacked months after the first share its weekday row. */
	weekdaysShared: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
	/** The grid beside its week numbers. */
	gridRow: { display: 'flex', alignItems: 'flex-start' },
	/** FF's muted week-number column, three quarters of a day wide. */
	weekNumbers: {
		display: 'flex',
		flexDirection: 'column',
		flexShrink: 0,
		width: `calc(${size.control} * 0.75)`,
		paddingBlockStart: size.control,
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariantNumeric: 'tabular-nums',
		userSelect: 'none',
	},
	weekNumber: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		height: size.control,
	},
	/** `cellSize`: the square of a day (and a weekday column's width). */
	cell: (px: string) => ({ width: px, height: px }),
	cellColumn: (px: string) => ({ width: px }),
	weekNumbersCell: (px: string) => ({
		width: `calc(${px} * 0.75)`,
		paddingBlockStart: px,
	}),
	weekNumberCell: (px: string) => ({ height: px }),
	/** Stacked: the weekday row is out of the flow, so no room above. */
	weekNumbersStacked: { paddingBlockStart: 0 },
	/** UI SDK's grid: a table of fixed square cells. */
	grid: {
		borderCollapse: 'collapse',
		borderSpacing: 0,
		tableLayout: 'fixed',
	},
	weekday: {
		width: size.control,
		height: size.control,
		padding: 0,
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontWeight: 'inherit',
		textAlign: 'center',
	},
	/** UI SDK's day: the cell that takes focus and carries a range's band. */
	day: {
		position: 'relative',
		boxSizing: 'border-box',
		width: size.control,
		height: size.control,
		padding: 0,
		textAlign: 'center',
		verticalAlign: 'middle',
		cursor: {
			default: 'pointer',
			':is([data-disabled], [data-outside])': 'default',
		},
		borderRadius: 0,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
			[forced]: { default: 'none', ':focus-visible': '2px solid Highlight' },
		},
		outlineOffset: -2,
	},
	/**
	 * A range's band behind the mark: the whole cell in its middle, the half
	 * toward the rest of the range at an end; the proposal's lighter tint.
	 */
	band: {
		position: 'absolute',
		insetBlock: 0,
		insetInlineStart: {
			default: 0,
			[stylex.when.ancestor(start, dayMarker)]: '50%',
		},
		insetInlineEnd: {
			default: 0,
			[stylex.when.ancestor(end, dayMarker)]: '50%',
		},
		backgroundColor: {
			default: 'transparent',
			[stylex.when.ancestor(`${preview}:not(${ended})`, dayMarker)]: proposal(),
			[stylex.when.ancestor(middle, dayMarker)]: band(),
			[stylex.when.ancestor(start, dayMarker)]: band(),
			[stylex.when.ancestor(end, dayMarker)]: band(),
			[forced]: 'transparent',
		},
		pointerEvents: 'none',
	},
	/** The round mark inside a day: the number, filled when selected. */
	mark: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'inline-flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		width: '100%',
		height: '100%',
		borderRadius: shape.item,
		fontSize: size.text,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		fontVariationSettings: {
			default: font.normal,
			[stylex.when.ancestor(':is([data-today])', dayMarker)]: font.semibold,
		},
		textDecoration: {
			default: 'none',
			[stylex.when.ancestor(':is([data-unavailable])', dayMarker)]:
				'line-through',
		},
		color: {
			default: colors.foreground,
			[stylex.when.ancestor(':is([data-outside], [data-disabled])', dayMarker)]:
				colors.mutedForeground,
			[stylex.when.ancestor(
				':is([data-selected]):not([data-range-middle], [data-preview]:not([data-range-start], [data-range-end]))',
				dayMarker,
			)]: onSolid(),
			[forced]: 'CanvasText',
		},
		backgroundColor: {
			default: 'transparent',
			[stylex.when.ancestor(
				':is(:hover):not([data-disabled], [data-outside], [data-selected])',
				dayMarker,
			)]: { default: null, [canHover]: colors.hover },
			[stylex.when.ancestor(
				':is([data-selected]):not([data-range-middle], [data-preview]:not([data-range-start], [data-range-end]))',
				dayMarker,
			)]: solid(),
			[forced]: {
				default: 'Canvas',
				[stylex.when.ancestor(':is([data-selected])', dayMarker)]: 'Highlight',
			},
		},
		forcedColorAdjust: 'none',
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
	},
	/** A day's detail under its number (a price, a count). */
	detail: {
		marginTop: 2,
		fontSize: size.micro,
		lineHeight: 1,
		color: 'inherit',
		opacity: 0.7,
	},
	/**
	 * A detail in a status tone (a good deal in green): the tone's text color at
	 * full strength, except on a selected day, which keeps the fill's text.
	 */
	detailSuccess: {
		color: {
			default: success.text,
			[stylex.when.ancestor(':is([data-selected])', dayMarker)]: 'inherit',
		},
		opacity: 1,
	},
	detailWarning: {
		color: {
			default: warning.text,
			[stylex.when.ancestor(':is([data-selected])', dayMarker)]: 'inherit',
		},
		opacity: 1,
	},
	detailDanger: {
		color: {
			default: danger.text,
			[stylex.when.ancestor(':is([data-selected])', dayMarker)]: 'inherit',
		},
		opacity: 1,
	},
})
