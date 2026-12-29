import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const scrollEffectStyles = stylex.create({
	bar: {
		left: 0,
		right: 0,
		zIndex: 50,
		transformOrigin: 'left',
		backgroundColor: colors.foreground,
	},
	top: { top: 0 },
	bottom: { bottom: 0 },
	fixed: { position: 'fixed' },
	absolute: { position: 'absolute' },
	height: (height: number) => ({ height }),
	circle: { color: colors.foreground },
	track: { stroke: 'currentColor', opacity: 0.15 },
	stroke: { stroke: 'currentColor' },
})
