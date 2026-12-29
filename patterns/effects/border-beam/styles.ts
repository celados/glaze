import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const borderBeamStyles = stylex.create({
	root: {
		position: 'relative',
		isolation: 'isolate',
		color: colors.foreground,
		colorScheme: colors.scheme,
	},
})
