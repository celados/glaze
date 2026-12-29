import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

// What Fluid Functionalism's toggle-row lists share (registry/radix/
// checkbox-group.tsx, radio-group.tsx): the group shell, the layers
// src/motion/fluid/group.ts draws (hover highlight, selected background, focus
// ring) and the stacked semibold-sizer label. Tailwind preflight's
// `box-sizing: border-box` and `font-family` are stated here because Glaze
// consumers do not load it.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'

export const fluidListStyles = stylex.create({
	group: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		width: '100%',
		userSelect: 'none',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	highlight: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		backgroundColor: colors.hover,
		borderRadius: shape.bg,
	},
	selected: {
		position: 'absolute',
		pointerEvents: 'none',
		backgroundColor: colors.active,
	},
	// One ring sits 2px outside the row; focusRing is the row radius + 2px.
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
	// A floor, not a fixed height: one line sits on the ladder's control height
	// (the padding alone stays under it, so the label's text-box trim cannot
	// shrink the row: 12px at 36, 8px at 28), and a long label wraps and grows
	// the row instead of spilling into the next one.
	row: {
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		minHeight: size.control,
		paddingBlock: `calc((${size.control} - 12px) / 2)`,
		boxSizing: 'border-box',
		alignItems: 'center',
		gap: size.gap,
		borderRadius: shape.item,
		paddingInline: size.px,
		cursor: 'pointer',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- ring layer drawn by src/motion/fluid/group.ts (fluid-list ring)
		outline: 'none',
	},
	rowDisabled: { opacity: 0.5, pointerEvents: 'none' },
	labelCell: {
		display: 'inline-grid',
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	// A long label breaks anywhere and the row grows (min-width 0 lets the flex
	// item shrink below its content).
	labelWrap: { minWidth: 0, overflowWrap: 'anywhere' },
	trim: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
	stack: { gridColumnStart: 1, gridRowStart: 1 },
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	label: {
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	labelOn: { color: colors.foreground },
	labelBold: { fontVariationSettings: font.semibold },
})
