import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const thinkingOrbStyles = stylex.create({
	root: {
		display: 'inline-block',
		flexShrink: 0,
		verticalAlign: 'middle',
		colorScheme: colors.scheme,
	},
	size: (size: number) => ({ width: size, height: size }),
})
