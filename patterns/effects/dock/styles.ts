import { brand, colors, shadows, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
// Derived from pinned beUI components/motion/dock.tsx.
export const dockStyles = stylex.create({
	root: {
		display: 'inline-flex',
		height: 'auto',
		alignItems: 'flex-end',
		gap: 6,
		borderRadius: shape.panel,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: `color-mix(in oklab, ${colors.card} 80%, transparent)`,
		paddingInline: 8,
		paddingBlock: 4,
		boxShadow: shadows.shadow7,
		backdropFilter: 'blur(24px)',
	},
	item: {
		position: 'relative',
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 9999,
		color: colors.foreground,
	},
	size: (size: number) => ({ width: size, height: size }),
	button: {
		cursor: 'pointer',
		borderWidth: 0,
		backgroundColor: 'transparent',
		padding: 0,
		outlineStyle: 'none',
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 2px ${colors.background}, 0 0 0 4px ${brand.focusRing}`,
		},
	},
	pill: {
		position: 'absolute',
		inset: 2,
		zIndex: -1,
		borderRadius: shape.container,
		backgroundColor: colors.hover,
		pointerEvents: 'none',
	},
	separator: {
		marginInline: 4,
		height: 24,
		width: 1,
		alignSelf: 'center',
		backgroundColor: colors.border,
	},
})
