import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Pagination in Fluid Functionalism's language, on UI SDK's Pagination
// (docs/ui-sdk-migration/components/pagination.md). FF has no pagination; the
// pages are its subtle tabs (registry/radix/tabs-subtle.tsx): standalone
// square cells on the control height, the current page on the `active` tint,
// a hover tint and one keyboard ring. The steps (Previous, Next, First, Last)
// are ghost icon Buttons (src/styles/button.ts). Every state is a selector on
// UI SDK's attributes (`data-current`, `aria-disabled`) and pseudo-classes.
//
// The hover tint is one surface gliding between the pages (`highlight`, the
// shared list highlight `attachFluidHover`), following the pointer and keyboard
// focus; each cell draws its own current tint and ring.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// FF's 80ms label fade (duration-80): `motion.colorFade`, as Tabs' labels
// (conventions §4).
const labelFade = () => motion.colorFade
const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list under
// Glaze's targets, which a `dir="rtl"` attribute never matches.
const rtl = ':is([dir="rtl"] *)'

export const paginationStyles = stylex.create({
	/** The navigation landmark: the pager's type and ink. */
	root: {
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	/** Glaze's `disabled`: FF Button's convention on the whole pager. */
	rootDisabled: { opacity: 0.5, pointerEvents: 'none' },
	/** The list: one row, no bullets; pages sit edge to edge. */
	list: {
		// The sliding highlight's box: it is placed among the pages in here.
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		flexWrap: 'nowrap',
		listStyle: 'none',
		margin: 0,
		padding: 0,
		userSelect: 'none',
	},
	/**
	 * Hover and keyboard focus: one surface (`attachFluidHover` on the list)
	 * that slides between the pages on the `fast` spring, the `hover` tint.
	 */
	highlight: { borderRadius: shape.bg, backgroundColor: colors.hover },
	/** An entry: as large as what it holds. */
	item: { display: 'flex', margin: 0, padding: 0 },
	/**
	 * A page: a square cell on the control height; the current one on the
	 * `active` tint, a hovered one on the `hover` tint, keyboard focus a ring 2px
	 * outside.
	 */
	link: {
		position: 'relative',
		display: 'inline-grid',
		placeItems: 'center',
		boxSizing: 'border-box',
		minWidth: size.control,
		height: size.control,
		paddingInline: 6,
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.bg,
		// Hover and keyboard focus are the list's one sliding surface
		// (`highlight`); a cell draws only the current tint.
		backgroundColor: {
			default: 'transparent',
			':is([data-current])': colors.active,
			[forced]: {
				default: 'transparent',
				':is([data-current])': 'Highlight',
			},
		},
		forcedColorAdjust: { default: null, [forced]: 'none' },
		color: {
			default: colors.mutedForeground,
			':focus-visible': colors.foreground,
			':is([data-current])': colors.foreground,
			[canHover]: { default: null, ':hover': colors.foreground },
			[forced]: {
				default: 'LinkText',
				':is([data-current])': 'HighlightText',
			},
		},
		fontVariationSettings: {
			default: font.normal,
			':is([data-current])': font.semibold,
		},
		font: 'inherit',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariantNumeric: 'tabular-nums',
		// A page rendered as a link (`getHref`, a router link).
		textDecoration: 'none',
		cursor: 'pointer',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 1,
		// The ring reaches 2px past the cell, over its neighbour: a focused page
		// stacks above the pages after it, or the next page's tint (the current
		// one, a hover) paints over the ring, as the old ring layer never let it.
		zIndex: { default: null, ':focus-visible': 1 },
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: labelFade(),
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * The label and its semibold copy share one grid cell. In a disabled pager
	 * the label dims, not the cell, so the current tint keeps the pager's 50% (FF
	 * Button's convention: the label at 0.5 × 0.5).
	 */
	stack: {
		gridColumnStart: 1,
		gridRowStart: 1,
		opacity: { default: null, ':is([aria-disabled="true"] > *)': 0.5 },
	},
	trim: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	// The bold copy is generated content (`data-label`), so it reserves the
	// semibold width without entering the element's text: a DOM text copy
	// would double the link's text ("44") for getByText and toHaveText.
	ghost: {
		visibility: 'hidden',
		fontVariationSettings: font.semibold,
		'::before': { content: 'attr(data-label)' },
	},
	/** A gap in the range: a muted dots glyph on a page cell's box. */
	ellipsis: {
		display: 'inline-grid',
		placeItems: 'center',
		minWidth: size.control,
		height: size.control,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		userSelect: 'none',
	},
	/** First and Previous: 4px before the pages. */
	stepBefore: { marginInlineEnd: 4, '::after': { inset: 0 } },
	/** Next and Last: 4px after the pages. */
	stepAfter: { marginInlineStart: 4, '::after': { inset: 0 } },
	/** A step's glyph points the way the line reads. */
	glyph: { transform: { default: null, [rtl]: 'scaleX(-1)' } },
	/** The page as text in a compact pager ("Page 2 of 10"). */
	text: {
		display: 'flex',
		alignItems: 'center',
		paddingInline: 8,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
})
