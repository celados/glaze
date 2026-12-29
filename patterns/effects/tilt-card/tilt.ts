import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const tiltStyles = stylex.create({
	root: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: shape.panel,
		willChange: 'transform',
		transformStyle: 'preserve-3d',
	},
	glare: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 0,
		opacity: 0.15,
	},
	preview: {
		width: 280,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.card,
		padding: 32,
	},
	label: {
		fontSize: size.caption,
		lineHeight: '16px',
		textTransform: 'uppercase',
		letterSpacing: '0.05em',
		color: colors.mutedForeground,
	},
	title: {
		marginTop: 8,
		fontSize: 24,
		lineHeight: '32px',
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},
	description: {
		marginTop: 12,
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
})
