import * as stylex from '@stylexjs/stylex'

import { brand, colors, media } from '../../src/styles/tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

export const foundationPreviewStyles = stylex.create({
	stack: {
		display: 'grid',
		gap: 24,
		width: '100%',
		maxWidth: 460,
		minWidth: 0,
	},
	header: { display: 'grid', gap: 6 },
	title: {
		fontSize: 20,
		fontWeight: 500,
		letterSpacing: '-0.03em',
		color: colors.foreground,
	},
	description: {
		fontSize: 13,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	row: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
	columns: {
		display: 'grid',
		alignItems: 'start',
		gap: 20,
		gridTemplateColumns: { default: '1fr 1fr', [media.mobile]: '1fr' },
	},
	stateButton: {
		paddingBlock: 5,
		paddingInline: 10,
		borderRadius: 6,
		fontSize: 11,
		borderWidth: 1,
		borderColor: colors.border,
		color: colors.mutedForeground,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.card },
		},
		outlineStyle: 'none',
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${brand.focusRing}`,
		},
	},
	stateActive: {
		color: colors.foreground,
		backgroundColor: colors.card,
		borderColor: colors.border,
	},
	result: {
		minHeight: 20,
		fontSize: 12,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
})
