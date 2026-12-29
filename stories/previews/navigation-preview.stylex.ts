import * as stylex from '@stylexjs/stylex'
export const navigationPreviewStyles = stylex.create({
	full: { width: '100%' },
	center: { display: 'flex', width: '100%', justifyContent: 'center' },
	tocFrame: {
		display: 'flex',
		minHeight: 360,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
	},
	toc: { width: 208 },
	tocItem: { fontSize: 16, lineHeight: '24px' },
	icon: { width: 20, height: 20 },
})
