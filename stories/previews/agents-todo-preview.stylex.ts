import * as stylex from '@stylexjs/stylex'

import { brand, colors } from '../../src/styles/tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

export const todoPreviewStyles = stylex.create({
	root: { position: 'relative', height: 330, width: '100%', maxWidth: 512 },
	replay: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		borderRadius: 9999,
		paddingInline: 8,
		paddingBlock: 4,
		fontSize: 12,
		lineHeight: '16px',
		fontWeight: 500,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.muted },
		},
		outlineWidth: 0,
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 2px ${brand.focusRing}`,
		},
	},
})
