import * as stylex from '@stylexjs/stylex'

import { colors } from '../../src/styles/tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

export const gesturePreviewStyles = stylex.create({
	shader: {
		display: 'flex',
		width: '100%',
		maxWidth: 672,
		flexDirection: 'column',
		gap: 20,
		padding: 24,
	},
	canvasFrame: {
		position: 'relative',
		height: 320,
		width: '100%',
		overflow: 'hidden',
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	absolute: { position: 'absolute', inset: 0 },
	tabList: {
		display: 'inline-flex',
		alignItems: 'center',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 8,
		borderRadius: 16,
		backgroundColor: colors.card,
		padding: 4,
		position: 'relative',
	},
	tab: {
		position: 'relative',
		zIndex: 1,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		whiteSpace: 'nowrap',
		backgroundColor: 'transparent',
		paddingInline: 16,
		paddingBlock: 8,
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 500,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		borderRadius: 9999,
		transitionProperty: 'color',
		transitionDuration: '150ms',
	},
	active: { color: colors.background },
	indicator: {
		position: 'absolute',
		top: 0,
		left: 0,
		backgroundColor: colors.foreground,
		borderRadius: 9999,
		pointerEvents: 'none',
	},
})
