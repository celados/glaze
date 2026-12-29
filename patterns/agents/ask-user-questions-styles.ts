import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Styles for AskUserQuestions (ask-user-questions.tsx), FF's
// registry/default/ask-user-questions.tsx. FF branches on the size variant and
// on Tailwind's `sm:` (640px); here the ladder is the `ask*` size tokens and
// `wide` is the same breakpoint. Tailwind preflight is stated where it
// mattered: box sizing, `font: inherit` on the textarea, a reset heading and
// button, the sans family and `line-height: 1.5`.
const wide = '@media (min-width: 640px)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const fade = '80ms'

export const askUserQuestionsStyles = stylex.create({
	card: {
		boxSizing: 'border-box',
		position: 'relative',
		width: '100%',
		maxWidth: 520,
		overflow: 'hidden',
		backgroundColor: colors.card,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	empty: { padding: 20 },
	emptyText: {
		margin: 0,
		fontSize: 13,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		paddingInline: { default: size.askPx, [wide]: size.askPxWide },
		paddingTop: { default: size.askHeaderPt, [wide]: size.askHeaderPtWide },
		paddingBottom: size.askHeaderPb,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
	// The question region's real height springs to its content's.
	region: { overflow: 'hidden' },
	content: {
		paddingInline: { default: size.askPx, [wide]: size.askPxWide },
	},
	contentFooter: { paddingBottom: 4 },
	contentBare: {
		paddingBottom: { default: size.askBottom, [wide]: size.askBottomWide },
	},
	stack: { display: 'flex', flexDirection: 'column', gap: 8 },
	title: {
		margin: 0,
		fontSize: size.title,
		fontWeight: 'inherit',
		lineHeight: size.titleLine,
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},

	// --- rows ---------------------------------------------------------------
	rows: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		marginInline: -12,
	},
	// The layers the fluid list draws, FF's order: field hint, hover highlight,
	// selected backgrounds (above the highlight), then the rows.
	hint: {
		position: 'absolute',
		pointerEvents: 'none',
		zIndex: 0,
		backgroundColor: colors.card,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		borderRadius: shape.bg,
	},
	highlight: { zIndex: 1 },
	selected: { zIndex: 2 },
	row: {
		boxSizing: 'border-box',
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		cursor: 'pointer',
		userSelect: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the group ring (ask-user-questions.motion.ts, attachFluidGroup)
		outline: 'none',
		borderRadius: shape.item,
		// An option row is UI SDK's Radio or Checkbox, a <button>: its defaults go.
		width: '100%',
		margin: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		fontFamily: 'inherit',
		fontSize: 'inherit',
		fontWeight: 'inherit',
		lineHeight: 'inherit',
		letterSpacing: 'inherit',
		textAlign: 'start',
		color: 'inherit',
		WebkitTapHighlightColor: 'transparent',
	},
	// The free-text Field spans the textarea and the footer's error without a box.
	fieldScope: { display: 'contents' },
	rowInline: {
		minHeight: size.askRowMin,
		paddingBlock: size.askRowPy,
	},
	rowStacked: {
		minHeight: size.askRowMinStacked,
		paddingBlock: size.askRowPyStacked,
	},
	rowCenter: { alignItems: 'center' },
	rowTop: { alignItems: 'flex-start' },
	// The chip on the left reads as a list marker, so it sits closer to the title.
	rowChipRight: { gap: 12, paddingLeft: 12, paddingRight: 6 },
	rowChipLeft: { gap: 8, paddingLeft: 6, paddingRight: 6 },
	rowChipLeftMulti: { paddingRight: 12 },
	body: {
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 0,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	bodyInline: { display: 'inline-flex', alignItems: 'center' },
	bodyStacked: { display: 'flex', flexDirection: 'column', gap: 2 },
	grid: { display: 'inline-grid' },
	gridFull: { display: 'inline-grid', width: '100%' },
	stackCell: { gridColumnStart: 1, gridRowStart: 1 },
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	optionTitle: {
		color: colors.foreground,
		fontVariationSettings: font.normal,
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: fade,
		transitionTimingFunction: tailwindEase,
	},
	optionTitleOn: { fontVariationSettings: font.semibold },
	description: { color: colors.mutedForeground },
	descriptionStacked: {
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},

	// --- chip and arrow -----------------------------------------------------
	slot: {
		position: 'relative',
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		width: size.askChipSlot,
		height: size.askChipSlot,
	},
	// The arrow slot of a chip-on-left row is 28px at every size, as FF's.
	slotArrow: { width: 28, height: 28 },
	slotUpInline: { marginTop: -5 },
	slotUpStacked: { marginTop: -1 },
	chip: {
		position: 'absolute',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: size.askChip,
		height: size.askChip,
		fontSize: 11,
		lineHeight: '14px',
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
		transitionProperty: 'opacity, font-variation-settings',
		transitionDuration: fade,
		transitionTimingFunction: tailwindEase,
	},
	chipFilled: { color: colors.foreground },
	chipBold: { fontVariationSettings: font.semibold },
	chipBox: { borderRadius: shape.bg },
	chipBoxOff: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	chipBoxOn: {
		backgroundColor: colors.foreground,
		color: colors.background,
	},
	chipHidden: { opacity: 0 },
	arrow: {
		position: 'absolute',
		inset: 0,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: colors.foreground,
		color: colors.background,
		borderRadius: shape.bg,
	},
	arrowClickable: { cursor: 'pointer' },
	// An option row's arrow is 14px at every size; the other row's steps down.
	arrowIcon: { display: 'block', width: 14, height: 14 },
	arrowIconField: {
		display: 'block',
		width: size.askArrowIcon,
		height: size.askArrowIcon,
	},

	// --- text fields --------------------------------------------------------
	field: {
		boxSizing: 'border-box',
		display: 'block',
		width: '100%',
		padding: 0,
		margin: 0,
		backgroundColor: 'transparent',
		borderWidth: 0,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- box :focus-within border in boxEmpty (filled box: caret only)
		outline: 'none',
		resize: 'none',
		overflow: 'hidden',
		fontFamily: 'inherit',
		// iOS Safari zooms into a focused field under 16px: touch screens get 16px
		// digits, and the 1px of padding they add is taken back so the row keeps
		// its height (FF fieldTouchClass, py-px -my-px).
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		lineHeight: size.bodyLine,
		paddingBlock: { default: 0, '@media (pointer: coarse)': 1 },
		marginBlock: { default: 0, '@media (pointer: coarse)': -1 },
		fontVariationSettings: font.normal,
		color: colors.foreground,
		'::placeholder': { color: colors.mutedForeground, opacity: 1 },
	},
	fieldCell: { gridColumnStart: 1, gridRowStart: 1 },
	// A free-text question: the box bleeds each side by what the rows pad, so its
	// fill spans their width while the text starts at the content edge.
	box: {
		boxSizing: 'border-box',
		position: 'relative',
		marginTop: 4,
		marginInline: `calc(-1 * ${size.askFieldBleed})`,
		paddingBlock: size.askFieldPy,
		paddingInline: size.px,
		cursor: 'text',
		borderRadius: shape.bg,
		transitionProperty: 'color, background-color, border-color, box-shadow',
		transitionDuration: '150ms',
		transitionTimingFunction: tailwindEase,
	},
	boxMultiline: { minHeight: 76 },
	boxSingle: { minHeight: size.askRowMin },
	boxEmpty: {
		backgroundColor: {
			default: null,
			':hover': {
				default: null,
				[canHover]: stylex.firstThatWorks(brand.soft, colors.hover),
			},
			':focus-within': colors.card,
		},
		boxShadow: {
			default: null,
			':focus-within': `inset 0 0 0 1px ${colors.border}`,
		},
	},
	boxFilled: {
		backgroundColor: stylex.firstThatWorks(brand.softActive, colors.active),
	},

	// --- footer -------------------------------------------------------------
	footer: {
		paddingTop: 4,
		paddingInline: { default: size.askPx, [wide]: size.askPxWide },
		paddingBottom: size.askFooterPb,
	},
	footerRow: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		marginInline: { default: -8, [wide]: -12 },
	},
	cluster: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
	},
	clusterStart: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
	error: {
		minWidth: 0,
		margin: 0,
		paddingInline: { default: 8, [wide]: 12 },
		textAlign: 'left',
		fontSize: 12,
		lineHeight: '16px',
		color: danger.text,
	},
	// The arrows hint at ←/→, which mobile has no keys for; the button's glyph
	// padding applies only where the glyph shows.
	// Back / Skip arrows and the Continue shortcut chip are desktop-only (no
	// physical keys on mobile): the slot drops out under 640px and the side it
	// held gets the symmetric padding back; on wide screens the glyph is the
	// button's leading/trailing icon (`buttonIconPx`).
	keySlot: { display: { default: 'none', [wide]: 'contents' } },
	leadingKeyPad: {
		paddingInlineStart: { default: size.buttonPx, [wide]: size.buttonIconPx },
	},
	trailingKeyPad: {
		paddingInlineEnd: { default: size.buttonPx, [wide]: size.buttonIconPx },
	},
	continueLabel: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
	},
})
