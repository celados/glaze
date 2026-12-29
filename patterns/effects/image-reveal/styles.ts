import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const imageRevealStyles = stylex.create({
	root: {
		position: 'relative',
		overflow: 'hidden',
		isolation: 'isolate',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
		colorScheme: colors.scheme,
		aspectRatio: '1',
		width: '100%',
	},
	image: {
		visibility: 'hidden',
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		objectFit: 'cover',
	},
	canvas: {
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		pointerEvents: 'none',
	},
	label: {
		position: 'absolute',
		inset: 0,
		display: 'grid',
		placeItems: 'center',
		fontSize: size.body,
		padding: 20,
		textAlign: 'center',
	},
})
