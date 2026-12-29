import * as stylex from '@stylexjs/stylex'
export const compactSwapStyles = stylex.create({
	root: {
		position: 'relative',
		display: 'inline-grid',
		alignItems: 'center',
		justifyContent: 'center',
	},
	content: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
})
