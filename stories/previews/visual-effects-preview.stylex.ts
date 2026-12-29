import * as stylex from '@stylexjs/stylex'

import { colors } from '../../src/styles/tokens.stylex'
export const visualEffectsPreviewStyles = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 'min(100%, 560px)',
	},
	grid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
	orb: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		padding: 16,
		borderRadius: 16,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
		fontSize: 12,
		textTransform: 'capitalize',
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		flexWrap: 'wrap',
	},
	card: {
		padding: 24,
		borderRadius: 16,
		backgroundColor: colors.card,
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	title: { fontSize: 16, fontWeight: 500, color: colors.foreground },
	note: { fontSize: 13, lineHeight: 1.6, color: colors.mutedForeground },
	image: { width: 'min(100%, 340px)', alignSelf: 'center' },
})
