import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Derived from pinned beUI components/motion/bounce-sidebar.tsx.
export const bounceTocStyles = stylex.create({
	root: { position: 'relative' },
	list: {
		position: 'relative',
		display: 'flex',
		listStyleType: 'none',
		flexDirection: 'column',
		gap: 6,
		paddingLeft: 24,
	},
	indicatorSlot: { pointerEvents: 'none', position: 'absolute', inset: 0 },
	indicator: {
		position: 'absolute',
		top: 0,
		left: 12,
		width: 6,
		height: 6,
		borderRadius: 9999,
		backgroundColor: colors.foreground,
	},
	item: { position: 'relative' },
	control: {
		display: 'flex',
		minHeight: 36,
		width: '100%',
		alignItems: 'center',
		gap: 8,
		borderRadius: shape.item,
		paddingInline: 8,
		textAlign: 'left',
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontVariationSettings: font.normal,
		outlineStyle: 'none',
		transitionProperty:
			'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: 'cubic-bezier(.4,0,.2,1)',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 2px ${colors.background}, 0 0 0 4px ${brand.focusRing}`,
		},
	},
	active: { color: colors.foreground },
	disabled: { opacity: 0.5, pointerEvents: 'none' },
	icon: { flexShrink: 0 },
})
