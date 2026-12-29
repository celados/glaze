import * as stylex from '@stylexjs/stylex'

import { colors } from '../../src/styles/tokens.stylex'
export const actionControlsPreviewStyles = stylex.create({
	row: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
	hold: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
	slide: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	notice: {
		height: 16,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	expandable: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 24,
	},
	controls: { display: 'flex', alignItems: 'center', gap: 8 },
	icon: { width: 16, height: 16 },
	actionIcon: { width: 14, height: 14, display: 'block' },
})
