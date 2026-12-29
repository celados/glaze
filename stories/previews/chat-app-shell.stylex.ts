import * as stylex from '@stylexjs/stylex'

import { brand, colors } from '../../src/styles/tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

export const chatPreviewShellStyles = stylex.create({
	root: {
		position: 'relative',
		width: '100%',
		backgroundColor: colors.background,
		paddingInline: { default: 0, '@media (min-width:640px)': 12 },
		paddingBlock: { default: 8, '@media (min-width:640px)': 12 },
	},
	expanded: {
		position: 'fixed',
		inset: 0,
		zIndex: 100,
		height: '100dvh',
		overscrollBehavior: 'contain',
		padding: { default: 12, '@media (min-width:640px)': 16 },
	},
	toggle: {
		position: 'absolute',
		top: 20,
		right: 96,
		zIndex: 50,
		display: 'grid',
		width: 40,
		height: 40,
		placeItems: 'center',
		borderRadius: 9999,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.border} 80%, transparent)`,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.background} 90%, transparent)`,
			':hover': { default: null, [canHover]: colors.muted },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backdropFilter: 'blur(8px)',
		transition: 'color .15s, background-color .15s',
		outline: 'none',
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${colors.background}, 0 0 0 4px ${brand.focusRing}`,
		},
	},
	iconRoot: {
		position: 'relative',
		display: 'inline-grid',
		flexShrink: 0,
		placeItems: 'center',
		overflow: 'hidden',
	},
	icon: { width: 16, height: 16 },
})
