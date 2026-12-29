import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

// Breadcrumb: a trail of the app's links to the current page, style only (no
// UI SDK part: the crumbs are the app's router links, so there is no Glaze
// component and no primitive). FF's look: muted crumbs on one row, each one
// segment item high with the row padding; the separator is each crumb's
// trailing chevron, inside the crumb, so crumbs sit flush and the hover covers
// it; the last item drops it. A crumb lights to the foreground on hover and
// keyboard focus; the current page (`aria-current="page"`) is foreground,
// regular weight, and the one crumb that gives way: its name truncates in
// place, while links stop at 12rem (10rem compact). A crumb that opens a menu
// (`aria-haspopup`) turns its chevron down while hovered, focused or open.
//
// FF's gliding highlight across crumbs is one surface (`highlight`) that the
// app attaches with `attachFluidHover` on the `<ol>`. The selectors read only native attributes and
// structure (`:last-child`, `aria-current`, `aria-haspopup`,
// `aria-expanded`), never `data-*`.

const forced = '@media (forced-colors: active)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list (as in
// accordion.stylex.ts).
const rtl = ':is([dir="rtl"] *)'
const lastItem = ':is(li:last-child > * > *, li:last-child > *)'
// A menu crumb's chevron turns down while the crumb is hovered (a pointer
// that hovers), focused or open.
const menuHover = ':is([aria-haspopup]:hover > *)'
const menuOpen =
	':is([aria-haspopup]:focus-visible > *, [aria-haspopup][aria-expanded="true"] > *)'

export const breadcrumbStyles = stylex.create({
	/** The `<nav>`: a landmark; positioning only. */
	root: { position: 'relative', minWidth: 0 },
	/** The `<ol>`: one row that never wraps. */
	list: {
		// The sliding hover's box (`highlight`).
		position: 'relative',
		display: 'flex',
		flexWrap: 'nowrap',
		alignItems: 'center',
		minWidth: 0,
		margin: 0,
		padding: 0,
		listStyle: 'none',
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
	},
	/** An `<li>`: keeps its width; only the current page's item gives way. */
	item: {
		display: 'inline-flex',
		alignItems: 'center',
		minWidth: 0,
		flexShrink: {
			default: 0,
			':has(> [aria-current="page"])': 1,
		},
	},
	/**
	 * FF's gliding highlight across the crumbs: one surface on the `fast`
	 * spring (`attachFluidHover` on the `<ol>`), the crumb's radius.
	 */
	highlight: { borderRadius: shape.item },
	/** Every crumb's box: one segment item high, row padding, an icon gap. */
	crumb: {
		position: 'relative',
		display: 'inline-flex',
		alignItems: 'center',
		minWidth: 0,
		flexShrink: 0,
		boxSizing: 'border-box',
		height: size.segmentItem,
		paddingInline: size.itemPx,
		// A trailing chevron carries its own side bearing.
		paddingInlineEnd: {
			default: `calc(${size.itemPx} - 2px)`,
			':is(li:last-child > *)': size.itemPx,
		},
		gap: `calc(${size.gap} - 2px)`,
		whiteSpace: 'nowrap',
		borderRadius: shape.item,
		fontVariationSettings: font.normal,
		textDecoration: 'none',
		fontSize: 'inherit',
		fontFamily: 'inherit',
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.mutedForeground,
	},
	/** A link or button in the trail: muted, lit on hover and focus. */
	link: {
		maxWidth: '12rem',
		cursor: 'pointer',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
			':focus-visible': colors.foreground,
			':is([aria-haspopup][aria-expanded="true"])': colors.foreground,
		},
		// Hover is the trail's one sliding surface (`highlight`); an open menu
		// crumb keeps its own tint.
		backgroundColor: {
			default: 'transparent',
			':is([aria-haspopup][aria-expanded="true"])': colors.hover,
		},
		// eslint-disable-next-line glaze-stylex/focus-outline -- the ring is the 1px outline below, as FF's ring-1
		outline: 'none',
		outlineStyle: { default: null, ':focus-visible': 'solid' },
		outlineWidth: { default: null, ':focus-visible': 1 },
		outlineOffset: 0,
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		transitionProperty: 'color, background-color',
		transitionDuration: '80ms',
		transitionTimingFunction: 'ease-out',
	},
	/** `compact`: links stop at 10rem. */
	linkCompact: { maxWidth: '10rem' },
	/** The current page: foreground, not a link; truncates in place. */
	page: {
		flexShrink: 1,
		cursor: 'default',
		color: { default: colors.foreground, [forced]: 'CanvasText' },
	},
	/** A crumb's text: cut with an ellipsis when the crumb runs out of room. */
	label: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	/** A leading glyph: the size ladder's icon. */
	icon: {
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
	},
	/** The trailing chevron; hidden on the last item, turned on a menu crumb. */
	separator: {
		display: { default: 'inline-flex', [lastItem]: 'none' },
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		width: `calc(${size.icon} - 2px)`,
		height: `calc(${size.icon} - 2px)`,
		color: colors.mutedForeground,
		userSelect: 'none',
		// Right to left the chevron mirrors, so it turns the other way to point down.
		scale: { default: null, [rtl]: '-1 1' },
		rotate: {
			default: '0deg',
			[menuHover]: {
				default: null,
				[canHover]: { default: '90deg', [rtl]: '-90deg' },
			},
			[menuOpen]: { default: '90deg', [rtl]: '-90deg' },
		},
		transitionProperty: { default: 'rotate', [reduced]: 'none' },
		transitionDuration: '150ms',
		transitionTimingFunction: 'ease-out',
	},
	/** The collapsed middle of a long trail: the ellipsis glyph. */
	ellipsis: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: size.icon,
		height: size.icon,
	},
})
