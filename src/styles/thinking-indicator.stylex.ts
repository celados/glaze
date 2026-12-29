import * as stylex from '@stylexjs/stylex'

import { colors, font, size } from './tokens.stylex'

// The Fluid Functionalism ThinkingIndicator (registry/default/thinking-indicator.tsx,
// `shimmer-text` and `shimmer` in app/globals.css): a glyph that morphs between a
// circle and an infinity sign and a label that cycles through words. Preflight's
// `svg { display: block }`, line height and the sans family are stated here.
const shimmer = stylex.keyframes({
	'0%': { backgroundPosition: '0% 0' },
	'100%': { backgroundPosition: '100% 0' },
})

const ink = 'light-dark(#a3a3a3, #525252)'
const bright = 'light-dark(#525252, #a3a3a3)'

export const thinkingIndicatorStyles = stylex.create({
	root: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingBlock: 8,
		paddingInline: 12,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
	glyph: {
		display: 'block',
		flexShrink: 0,
		width: size.thinkingGlyph,
		height: size.thinkingGlyph,
		color: colors.mutedForeground,
	},
	// Every word sits in the same grid cell; overflow clips them as they roll in
	// from below and out the top, like a slot.
	words: {
		display: 'inline-grid',
		overflow: 'hidden',
		fontSize: size.body,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
	},
	// The imperative words share the stage's own single cell.
	stage: { display: 'inline-grid', gridColumnStart: 1, gridRowStart: 1 },
	cell: { gridColumnStart: 1, gridRowStart: 1 },
	measure: { visibility: 'hidden' },
	// Transparent text over a 300%-wide gradient clipped to the letters, sweeping
	// every 1.5s; the bright band inverts per theme.
	word: {
		color: 'transparent',
		backgroundImage: `linear-gradient(90deg, ${ink} 0%, ${ink} 35%, ${bright} 50%, ${ink} 65%, ${ink} 100%)`,
		backgroundSize: '300% 100%',
		backgroundClip: 'text',
		WebkitBackgroundClip: 'text',
		animationName: shimmer,
		animationDuration: '1.5s',
		animationTimingFunction: 'ease-in-out',
		animationIterationCount: 'infinite',
	},
})
