import * as stylex from '@stylexjs/stylex'

export const previewStyles = stylex.create({
	accordionStage: {
		display: 'flex',
		minHeight: 384,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
	},
	accordionBox: { width: '100%', maxWidth: 384, height: 480 },
	icon: { width: 16, height: 16, flexShrink: 0 },
})
