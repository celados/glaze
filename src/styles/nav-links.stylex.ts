import * as stylex from '@stylexjs/stylex'

import { scrollFade } from './scroll-fade.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Underline nav links (`src/stylex/nav-links.ts`): Tabs' `underline` look for
// a row (or vertical column) of page links (`<nav>` + `<a>` with
// `aria-current="page"`). Links are navigation, not tabs (no `role="tablist"`,
// no `TabsIndicator` / `--active-tab-*`). Style only: no UI SDK part and no
// Glaze component, because each link is the app's own `<a>` or router link.
//
// The selectors read only native attributes and pseudo-classes
// (`aria-current="page"`, `aria-disabled="true"`, `:hover`, `:focus-visible`),
// never `data-*`.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
// Not `:dir(rtl)`: Lightning CSS lowers it to `:lang()`.
const rtl = ':is([dir="rtl"] *)'
const current = ':is([aria-current="page"])'
const disabled = ':is([aria-disabled="true"])'
const hovered = ':is(:not([aria-disabled="true"]):hover)'
const inCurrent = ':is([aria-current="page"] *)'
const inHovered = ':is(a:not([aria-disabled="true"]):hover *)'
const inFocused = ':is(a:focus-visible *)'

const barColor = () =>
	stylex.firstThatWorks(brand.mark, brand.primary, colors.foreground)

export const navLinksStyles = stylex.create({
	/**
	 * The `<nav>` (or `<ul>`): a row of links over a 1px hairline that scrolls
	 * sideways when it overflows. -4px margins with 4px padding give the 1px
	 * focus ring room inside the scroller.
	 */
	list: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		gap: 2,
		userSelect: 'none',
		overflowX: 'auto',
		maxWidth: 'none',
		scrollbarWidth: 'none',
		'::-webkit-scrollbar': { display: 'none' },
		marginInline: -4,
		marginBlock: -4,
		paddingInline: 4,
		paddingBlock: 4,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		backgroundImage: `linear-gradient(${colors.border}, ${colors.border})`,
		backgroundRepeat: 'no-repeat',
		backgroundPosition: 'left bottom',
		backgroundSize: '100% 1px',
		backgroundOrigin: 'content-box',
		backgroundClip: 'content-box',
		'@media (forced-colors: active)': {
			backgroundImage: 'linear-gradient(CanvasText, CanvasText)',
		},
	},
	/** Vertical column: the 1px hairline runs down the inline-start edge. */
	listVertical: {
		flexDirection: 'column',
		alignItems: 'stretch',
		overflowX: 'visible',
		flexShrink: 0,
		backgroundPosition: { default: 'left top', [rtl]: 'right top' },
		backgroundSize: '1px 100%',
	},
	/** Compact edge fade on an overflowing horizontal nav-links row. */
	fadeSize: { [scrollFade.size]: '24px' },
	/**
	 * One page link (`<a>`): transparent cell over the hairline, muted until
	 * hovered, focused or current (`aria-current="page"`). The current link
	 * draws the 2px underline bar on `::before`, inset to its horizontal padding
	 * (inline-start edge when vertical).
	 */
	link: {
		position: 'relative',
		zIndex: 1,
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: size.gap,
		boxSizing: 'border-box',
		height: `calc(${size.control} + 8px)`,
		paddingInline: size.px,
		borderRadius: shape.bg,
		cursor: { default: 'pointer', [disabled]: 'default' },
		backgroundColor: 'transparent',
		borderWidth: 0,
		margin: 0,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 1,
		fontFamily: 'inherit',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: {
			default: font.normal,
			[current]: font.semibold,
		},
		color: {
			default: colors.mutedForeground,
			[current]: colors.foreground,
			':focus-visible': colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[current]: colors.foreground,
				':focus-visible': colors.foreground,
				[hovered]: colors.foreground,
			},
		},
		textAlign: 'start',
		textDecoration: 'none',
		whiteSpace: 'nowrap',
		opacity: { default: null, [disabled]: 0.5 },
		pointerEvents: { default: null, [disabled]: 'none' },
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
		'::before': {
			content: { default: null, [current]: '""' },
			position: 'absolute',
			pointerEvents: 'none',
			insetInlineStart: size.px,
			insetInlineEnd: size.px,
			bottom: 0,
			height: 2,
			backgroundColor: { default: barColor(), [forced]: 'Highlight' },
		},
	},
	/** Vertical link: control height, 2px active bar down the inline-start edge. */
	linkVertical: {
		height: size.control,
		'::before': {
			insetInlineStart: 0,
			insetInlineEnd: 'auto',
			top: 0,
			bottom: 0,
			width: 2,
			height: 'auto',
		},
	},
	/**
	 * Hover pill (`attachFluidHover` on the `<nav>`): sits on the control height
	 * (a transparent 4px border above and below clips it), with a 2px gap above
	 * the underline bar.
	 */
	highlight: {
		zIndex: 0,
		borderRadius: shape.bg,
		boxSizing: 'border-box',
		backgroundClip: 'padding-box',
		borderStyle: 'solid',
		borderColor: 'transparent',
		borderWidth: 0,
		backgroundColor: colors.hover,
		borderTopWidth: 4,
		borderBottomWidth: 4,
	},
	highlightVertical: {
		borderTopWidth: 0,
		borderBottomWidth: 0,
	},
	/** Optional leading icon wrapper (`<span aria-hidden="true">`). */
	icon: {
		display: 'flex',
		flexShrink: 0,
	},
	/** Optional leading glyph: muted, foreground and stroke 2 when active. */
	glyph: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[inCurrent]: 2,
			[inFocused]: 2,
			[canHover]: {
				default: 1.5,
				[inCurrent]: 2,
				[inFocused]: 2,
				[inHovered]: 2,
			},
		},
		color: {
			default: colors.mutedForeground,
			[inCurrent]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inCurrent]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
		},
		transitionProperty: 'color, stroke-width',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * Optional zero-shift label cell: an invisible semibold copy reserves the
	 * current-page width, so navigating between links does not shift neighbours.
	 */
	labelCell: {
		display: 'inline-grid',
		whiteSpace: 'nowrap',
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	stack: { gridColumnStart: 1, gridRowStart: 1 },
	trim: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	label: {
		color: {
			default: colors.mutedForeground,
			[inCurrent]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inCurrent]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
		},
		fontVariationSettings: {
			default: font.normal,
			[inCurrent]: font.semibold,
		},
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
})
