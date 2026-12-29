import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

// Fluid Functionalism NavMenu and NavItem (registry/default/nav-menu.tsx and
// nav-item.tsx): a flat list of links on one fluid hover scope, with a spring
// active-route background and a keyboard ring that travel between the rows.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'

export const navMenuStyles = stylex.create({
	nav: {
		position: 'relative',
		display: 'flex',
		width: '100%',
		flexDirection: 'column',
		userSelect: 'none',
	},
	highlight: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		backgroundColor: colors.hover,
		borderRadius: shape.bg,
	},
	active: {
		position: 'absolute',
		pointerEvents: 'none',
		backgroundColor: colors.active,
	},
	ring: {
		position: 'absolute',
		pointerEvents: 'none',
		zIndex: 20,
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: brand.focusRing,
		borderRadius: shape.focusRing,
	},

	// Fixed height (was py-1.5 around a 19.5px line box) so the text-box trim on
	// the label does not shrink the row.
	item: {
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		alignItems: 'center',
		boxSizing: 'border-box',
		height: size.navRow,
		paddingInline: 12,
		cursor: 'pointer',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- ring layer from src/motion/fluid/nav-menu.ts (roving tabindex links)
		outline: 'none',
		textDecoration: 'none',
		color: 'inherit',
		borderRadius: shape.item,
	},
	icon: {
		flexShrink: 0,
		display: 'block',
		marginRight: 8,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
		transitionProperty: 'color, stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	iconLit: { color: colors.foreground },
	labelBox: {
		display: 'inline-grid',
		flex: '1 1 0%',
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	labelCell: {
		gridColumnStart: 1,
		gridRowStart: 1,
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	label: {
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	labelLit: { color: colors.foreground },
	labelBold: { fontVariationSettings: font.semibold },
	dot: {
		display: 'inline-block',
		marginLeft: 8,
		width: 6,
		height: 6,
		borderRadius: 'calc(infinity * 1px)',
		verticalAlign: 'middle',
		backgroundColor: 'oklch(62.3% 0.214 259.815)',
	},
	dotTint: (backgroundColor: string) => ({ backgroundColor }),
})

export { colorTransition }
