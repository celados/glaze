import { colors, font, shadows, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const dynamicIslandStyles = stylex.create({
	root: {
		position: 'relative',
		display: 'inline-flex',
		alignItems: 'flex-start',
		justifyContent: 'center',
		overflow: 'hidden',
		backgroundColor: colors.foreground,
		color: colors.background,
		boxShadow: shadows.shadow7,
		borderRadius: 32,
		width: 126,
		height: 37,
	},
	sizer: { width: 'max-content' },
	slot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		transformOrigin: 'top center',
	},
	compact: {
		minHeight: 37,
		minWidth: 126,
		gap: 8,
		paddingInline: 16,
		paddingBlock: 6,
		fontSize: size.caption,
		lineHeight: '16px',
		fontVariationSettings: font.normal,
	},
	view: { paddingInline: 24, paddingBlock: 16 },
})
