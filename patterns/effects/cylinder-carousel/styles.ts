import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const cylinderCarouselStyles = stylex.create({
	stage: {
		position: 'relative',
		width: '100%',
		touchAction: 'none',
		outlineStyle: 'none',
		clipPath: 'inset(0)',
		userSelect: 'none',
		WebkitTouchCallout: 'none',
		cursor: { default: 'grab', ':active': 'grabbing' },
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px color-mix(in oklch, ${colors.foreground} 20%, transparent)`,
		},
	},
	ball: { position: 'absolute', top: '50%', left: '50%' },
})
