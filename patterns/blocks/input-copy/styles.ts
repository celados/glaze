import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

import { inputCopyMarker } from './marker.stylex'

// Styles for InputCopy (index.tsx), FF's registry/default/input-copy.tsx: one
// button row holding a value and a copy action; hovering anywhere on it tints
// the value (a <mark>) and thickens the glyph strokes (FF's `group-hover`).
// Tailwind's `duration-80` fades are the 80ms transitions below; `font-mono`
// is Tailwind's monospace stack, carried by `font.mono`. FF's `type.body`
// (13/20, 12/18 compact) is `size.body` / `size.bodyLine`, and its `py-2` /
// `py-1` ladder is `size.copyPy`, so a pinned `size` steps the row 36 → 26px.
const canHover = '@media (hover: hover) and (pointer: fine)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'

export const inputCopyStyles = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		fontFamily: font.sans,
		color: colors.foreground,
	},
	rootDisabled: { opacity: 0.5, pointerEvents: 'none' },
	label: {
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
	},
	inset: { paddingInlineStart: 4 },
	row: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		width: '100%',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.input,
		backgroundColor: 'transparent',
		color: 'inherit',
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		textAlign: 'start',
		cursor: 'pointer',
		outline: 'none',
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: 'color, background-color, border-radius, box-shadow',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		WebkitTapHighlightColor: 'transparent',
	},
	value: {
		boxSizing: 'border-box',
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		minWidth: 0,
		paddingBlock: size.copyPy,
		color: colors.foreground,
		fontFamily: font.mono,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		textAlign: 'left',
		userSelect: 'none',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	mark: {
		color: colors.foreground,
		backgroundColor: {
			default: 'transparent',
			[stylex.when.ancestor(':hover', inputCopyMarker)]: {
				default: null,
				[canHover]: `color-mix(in oklab, ${brand.accent} 20%, transparent)`,
			},
		},
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	action: {
		boxSizing: 'border-box',
		position: 'relative',
		display: 'flex',
		flexShrink: 0,
		paddingBlock: size.copyPy,
		paddingInline: 6,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(':hover', inputCopyMarker)]: {
				default: null,
				[canHover]: colors.foreground,
			},
		},
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// The button variant also carries the label: a row of glyph and text.
	actionRow: {
		alignItems: 'center',
		gap: 6,
		fontSize: size.body,
		fontVariationSettings: font.normal,
	},
	// One state of the action: the glyph, or glyph and label. The swap motion
	// scales it from its center.
	slot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
	},
	failed: { color: danger.text },
	glyphBox: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
	glyph: { display: 'block', flexShrink: 0 },
	// Strokes thicken with the row's hover; the button variant's result glyphs
	// keep a fixed 2 (FF sets the attribute there and no hover class).
	stroke: {
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', inputCopyMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	strokeFixed: { strokeWidth: 2 },
	// The invisible "Copied" shares the grid cell with every label (Copy,
	// Copied, Failed), so the swap never changes the row's width.
	labelGrid: {
		display: 'inline-grid',
		textAlign: 'left',
		userSelect: 'none',
	},
	stack: { gridColumnStart: 1, gridRowStart: 1 },
	ghost: { visibility: 'hidden' },
	// The result, said once to a screen reader (the button's name changes too,
	// but a name change is not announced).
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})
