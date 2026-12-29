import * as stylex from '@stylexjs/stylex'

import { colors } from '../../src/styles/tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

export const dataControlsPreviewStyles = stylex.create({
	command: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
	},
	open: {
		display: 'inline-flex',
		height: 40,
		alignItems: 'center',
		borderRadius: 9999,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklch, ${colors.foreground} 20%, transparent)`,
			},
		},
		backgroundColor: colors.card,
		paddingInline: 20,
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 500,
		color: colors.foreground,
	},
	help: { fontSize: 14, lineHeight: '20px', color: colors.mutedForeground },
	kbd: {
		borderRadius: 4,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `${colors.border}`,
		backgroundColor: colors.card,
		paddingInline: 6,
		paddingBlock: 2,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.foreground,
	},
	search: {
		display: 'flex',
		width: '100%',
		maxWidth: 352,
		alignItems: 'center',
		gap: 12,
	},
})
