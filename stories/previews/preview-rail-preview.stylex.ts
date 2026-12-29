import * as stylex from '@stylexjs/stylex'
export const railPreviewStyles = stylex.create({
	root: { display: 'flex', width: '100%', flexDirection: 'column', gap: 32 },
	vertical: { marginInline: 'auto', height: 360, width: '100%', maxWidth: 672 },
	horizontal: {
		marginInline: 'auto',
		height: 280,
		width: '100%',
		maxWidth: 672,
	},
})
