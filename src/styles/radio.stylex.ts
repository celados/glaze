import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Fluid Functionalism RadioGroup (registry/radix/radio-group.tsx) on UI SDK's
// RadioGroup (docs/ui-sdk-migration/dom-contract.md#radio). Each row is a
// `<label>` around UI SDK's `<button role="radio">` (the circle) and its text;
// the group paints the rows' hover highlight, the selected background that
// springs between rows and the keyboard ring (src/motion/fluid/group.ts, the
// layers in fluid-list.stylex.ts). The circle's 1.5px border clears when
// checked and UI SDK's `RadioIndicator`, the dot, pops in from 30% on the
// `fast` spring and shrinks out over two thirds of `motion.fastExit` (FF's
// 0.04s). The label is muted, foreground while its row is active or checked,
// and semibold while checked; a hidden semibold copy holds its width.
//
// Every state is a selector on UI SDK's attributes (`data-checked`,
// `data-disabled`, `data-starting-style`, `data-ending-style`), the row's
// `:has(> [data-slot="radio"]…)` and `:hover`.

const canHover = '@media (hover: hover) and (pointer: fine)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const forced = '@media (forced-colors: active)'
const checked = ':is([data-checked])'
const rowDisabled = ':has(> [data-slot="radio"][data-disabled])'
// The parts after the circle read their row's radio.
const inChecked = ':is(:has(> [data-slot="radio"][data-checked]) > *)'
// The dot's presence: its first frame and its exit (UI SDK's attributes).
// UI SDK's indicator takes one style pass before `data-starting-style` lands
// (as Checkbox's, docs/ui-sdk-migration/upstream/checkbox-indicator-starting-style.issue.md):
// the starting pose is taken at once.
const starting = ':is([data-starting-style])'
const ending = ':is([data-ending-style])'

// Token reads stay inside functions called in `stylex.create`.
const dot = () =>
	stylex.firstThatWorks(brand.mark, brand.primary, colors.foreground)
const dotFg = () =>
	stylex.firstThatWorks(
		brand.markForeground,
		brand.primaryForeground,
		colors.background,
	)
const cardBorderChecked = () =>
	stylex.firstThatWorks(brand.border, colors.borderStrong)
// FF's dot exit, 0.04s: two thirds of the `fast` exit tween (0.06s).
const shrink = () => `calc(${motion.fastExit} * 2s / 3)`

export const radioStyles = stylex.create({
	/** Card groups space choice cards further apart than plain rows. */
	groupCard: {
		gap: size.gap,
	},
	/** A row: a `<label>` around the circle and its text. */
	row: {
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
	/** Row with a description aligns the leading radio with the first line. */
	rowWithDescription: {
		alignItems: 'flex-start',
	},
	/** Choice-card row: bordered surface reflecting checked and hover states. */
	rowCard: {
		flexDirection: 'row-reverse',
		alignItems: 'center',
		justifyContent: 'space-between',
		minHeight: size.askRowMin,
		paddingBlock: 10,
		paddingInline: 14,
		gap: 12,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':hover': {
				default: null,
				[canHover]: `inset 0 0 0 1px ${colors.borderStrong}`,
			},
			':has(> [data-slot="radio"][data-checked])': `inset 0 0 0 1px ${cardBorderChecked()}`,
			[forced]: {
				default: 'inset 0 0 0 1px CanvasText',
				':has(> [data-slot="radio"][data-checked])':
					'inset 0 0 0 2px Highlight',
			},
		},
		transitionProperty: 'box-shadow',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** The circle: UI SDK's radio button. */
	radio: {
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
		borderRadius: shape.round,
		borderColor: {
			default: colors.border,
			[checked]: 'transparent',
			[canHover]: {
				default: colors.border,
				':is(:not([data-checked]):is(:hover > *))': colors.borderStrong,
				[checked]: 'transparent',
			},
			[forced]: { default: 'CanvasText', ':is([data-disabled])': 'GrayText' },
		},
		backgroundColor: 'transparent',
		color: 'inherit',
		font: 'inherit',
		cursor: 'pointer',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the group's ring layer marks keyboard focus (src/motion/fluid/group.ts)
		outline: 'none',
		transitionProperty: 'border-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** The circle while its row is the active one (pointer or keyboard). */
	radioActive: {
		borderColor: { default: colors.borderStrong, [checked]: 'transparent' },
	},
	/** Leading radio circle pushed down slightly when stacked beside a description. */
	radioTop: {
		marginTop: 2,
	},
	/**
	 * Choice-card radio wearing a trailing keycap at rest and a filled tick
	 * when checked (FF's AskUserQuestions chip).
	 */
	radioChip: {
		position: 'relative',
		flexShrink: 0,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		width: size.askChip,
		height: size.askChip,
		margin: 0,
		padding: 0,
		borderStyle: 'solid',
		borderWidth: 1,
		borderRadius: shape.small,
		borderColor: {
			default: colors.border,
			[checked]: 'transparent',
			[canHover]: {
				default: colors.border,
				':is(:not([data-checked]):is(:hover > *))': colors.borderStrong,
				[checked]: 'transparent',
			},
			[forced]: { default: 'CanvasText', ':is([data-disabled])': 'GrayText' },
		},
		backgroundColor: 'transparent',
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: size.footnote,
		lineHeight: size.footnoteLine,
		cursor: 'pointer',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the group's ring layer marks keyboard focus (src/motion/fluid/group.ts)
		outline: 'none',
		transitionProperty: 'border-color, color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** UI SDK's `RadioIndicator`: the dot, mounted while checked. */
	indicator: {
		position: 'absolute',
		top: '50%',
		left: '50%',
		width: size.radioDot,
		height: size.radioDot,
		marginTop: `calc(${size.radioDot} / -2)`,
		marginLeft: `calc(${size.radioDot} / -2)`,
		borderRadius: shape.round,
		backgroundColor: { default: dot(), [forced]: 'CanvasText' },
		// Reduced motion keeps the fade and drops the pop.
		scale: {
			default: 1,
			[starting]: 0.3,
			[ending]: 0.3,
			'@media (prefers-reduced-motion: reduce)': 1,
		},
		opacity: { default: 1, [starting]: 0, [ending]: 0 },
		transitionProperty: 'scale, opacity',
		transitionDuration: {
			default: motion.fastSpringDuration,
			[starting]: '0s',
			[ending]: shrink(),
		},
		transitionTimingFunction: {
			default: motion.fastSpringEasing,
			[ending]: 'ease-in',
		},
	},
	/** Indicator inside a shortcut chip: filled box with a check icon. */
	indicatorChip: {
		position: 'absolute',
		inset: -1,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: shape.small,
		backgroundColor: { default: dot(), [forced]: 'Highlight' },
		color: { default: dotFg(), [forced]: 'HighlightText' },
		scale: {
			default: 1,
			[starting]: 0.6,
			[ending]: 0.6,
			'@media (prefers-reduced-motion: reduce)': 1,
		},
		opacity: { default: 1, [starting]: 0, [ending]: 0 },
		transitionProperty: 'scale, opacity',
		transitionDuration: {
			default: motion.fastSpringDuration,
			[starting]: '0s',
			[ending]: shrink(),
		},
		transitionTimingFunction: {
			default: motion.fastSpringEasing,
			[ending]: 'ease-in',
		},
	},
	/** The keycap text shown inside the trailing chip at rest. */
	keycap: {
		fontFamily: font.mono,
		fontSize: size.footnote,
		lineHeight: size.footnoteLine,
		color: 'inherit',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	/** The tick glyph inside the checked chip indicator. */
	tick: {
		display: 'block',
		width: 12,
		height: 12,
		strokeWidth: 2.25,
	},
	/** Trailing chip on a standard `row` variant when `shortcut` is set. */
	trailingChip: {
		position: 'relative',
		flexShrink: 0,
		marginInlineStart: 'auto',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		width: size.askChip,
		height: size.askChip,
		borderStyle: 'solid',
		borderWidth: 1,
		borderRadius: shape.small,
		borderColor: {
			default: colors.border,
			[inChecked]: 'transparent',
		},
		backgroundColor: {
			default: 'transparent',
			[inChecked]: { default: dot(), [forced]: 'Highlight' },
		},
		color: {
			default: colors.mutedForeground,
			[inChecked]: { default: dotFg(), [forced]: 'HighlightText' },
		},
		transitionProperty: 'background-color, border-color, color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** Keycap hidden while its row's radio is checked (on `row` trailingChip). */
	trailingKeycap: {
		opacity: {
			default: 1,
			':is(:has(> [data-slot="radio"][data-checked]) > * > *)': 0,
		},
		transitionProperty: 'opacity',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** Tick shown while its row's radio is checked (on `row` trailingChip). */
	trailingTick: {
		position: 'absolute',
		opacity: {
			default: 0,
			':is(:has(> [data-slot="radio"][data-checked]) > * > *)': 1,
		},
		scale: {
			default: 0.6,
			':is(:has(> [data-slot="radio"][data-checked]) > * > *)': 1,
			'@media (prefers-reduced-motion: reduce)': 1,
		},
		transitionProperty: 'opacity, scale',
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/** Column holding the title row and optional one-line description. */
	body: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 0,
		minWidth: 0,
		gap: 2,
	},
	/** Title row: label and optional inline badge. */
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: size.buttonGap,
		minWidth: 0,
	},
	/** One-line muted description under the title. */
	description: {
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	/** Card title stays ink at rest so it reads clearly above its muted description. */
	labelCard: {
		color: colors.foreground,
	},
	/** The label cell: two stacked copies, the hidden one semibold. */
	labelCell: {
		display: 'inline-grid',
		minWidth: 0,
		overflowWrap: 'anywhere',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[inChecked]: colors.foreground,
		},
		fontVariationSettings: { default: font.normal, [inChecked]: font.semibold },
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	labelActive: { color: colors.foreground },
	labelStack: {
		gridColumnStart: 1,
		gridRowStart: 1,
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	labelGhost: { visibility: 'hidden', fontVariationSettings: font.semibold },
})
