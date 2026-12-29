import * as stylex from '@stylexjs/stylex'

import { colors, shape } from './tokens.stylex'

// A loading placeholder (shadcn/FF `Skeleton`: `animate-pulse rounded-md
// bg-hover`): the hover fill, pulsing to half opacity every 2s. Public as the
// `skeleton()` style function (solid/skeleton).
const pulse = stylex.keyframes({ '50%': { opacity: 0.5 } })

export const skeletonStyles = stylex.create({
	root: {
		display: 'block',
		flexShrink: 0,
		backgroundColor: colors.hover,
		borderRadius: shape.small,
		animationName: {
			default: pulse,
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		animationDuration: '2s',
		animationTimingFunction: 'cubic-bezier(0.4, 0, 0.6, 1)',
		animationIterationCount: 'infinite',
	},
	line: { borderRadius: 9999 },
	circle: { borderRadius: '50%', aspectRatio: '1' },
	still: { animationName: 'none' },
})
