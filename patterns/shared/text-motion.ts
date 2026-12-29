import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// Derived from pinned beUI text/number components and lib/text-shimmer.ts; MIT.
const shimmer = stylex.keyframes({
	from: { backgroundPosition: '200% 0' },
	to: { backgroundPosition: '-200% 0' },
})
export const textMotionStyles = stylex.create({
	block: { display: 'block' },
	inline: { display: 'inline-block' },
	unit: {
		display: 'inline-block',
		whiteSpace: 'pre',
		willChange: 'transform, opacity, filter',
	},
	group: { display: 'inline-block', whiteSpace: 'pre' },
	// Baseline alignment keeps the number on the surrounding text's baseline.
	row: {
		display: 'inline-flex',
		alignItems: 'baseline',
		fontVariantNumeric: 'tabular-nums',
	},
	number: {
		display: 'inline-flex',
		alignItems: 'baseline',
		fontVariantNumeric: 'tabular-nums',
	},
	sr: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clip: 'rect(0, 0, 0, 0)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
	// A rolling place value. `overflow: clip` does not turn the box into a scroll
	// container, and the column stays in flow, so the box's baseline is the first
	// numeral's text baseline instead of its bottom edge.
	digit: {
		display: 'inline-block',
		overflow: 'clip',
		width: '1ch',
		height: '1.1em',
		flexShrink: 0,
	},
	// A DigitSwap slot: every glyph shares one grid cell, so the slot takes the
	// natural width and baseline of its character while old and new glyphs overlap.
	slot: {
		display: 'inline-grid',
		overflow: 'clip',
		flexShrink: 0,
		height: '1.1em',
	},
	space: { display: 'inline-block', width: '0.7ch' },
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		willChange: 'transform, filter',
	},
	numeral: {
		display: 'flex',
		height: '1.1em',
		alignItems: 'center',
		justifyContent: 'center',
		lineHeight: 1,
	},
	glyph: {
		gridArea: '1 / 1',
		display: 'block',
		whiteSpace: 'pre',
		lineHeight: '1.1',
	},
	cascade: {
		position: 'relative',
		marginBlock: '-0.08em',
		display: 'inline-block',
		maxWidth: '100%',
		whiteSpace: 'nowrap',
		paddingBlock: '0.08em',
		verticalAlign: 'bottom',
		clipPath: 'inset(0 -999px)',
	},
	measure: { visibility: 'hidden', display: 'inline-block', whiteSpace: 'pre' },
	cascadeLayer: {
		position: 'absolute',
		left: 0,
		top: '0.08em',
		display: 'inline-block',
		whiteSpace: 'pre',
	},
	shimmer: (duration: number) => ({
		display: 'inline-block',
		backgroundSize: '200% 100%',
		backgroundClip: 'text',
		color: 'transparent',
		backgroundImage: `linear-gradient(110deg,${colors.mutedForeground} 30%,${colors.foreground} 50%,${colors.mutedForeground} 70%)`,
		animationName: {
			default: shimmer,
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		'--text-shimmer-duration': `${duration}s`,
		animationDuration: 'var(--text-shimmer-duration)',
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite',
	}),
	chromatic: { display: 'inline-flex', alignItems: 'baseline' },
	nowrap: { whiteSpace: 'nowrap' },
	wordGrid: { position: 'relative', display: 'inline-grid' },
	wordMeasure: {
		visibility: 'hidden',
		gridColumnStart: '1',
		gridRowStart: '1',
		whiteSpace: 'nowrap',
	},
	sweep: (gradient: string) => ({
		position: 'absolute',
		insetInlineStart: 0,
		top: 0,
		whiteSpace: 'nowrap',
		backgroundClip: 'text',
		color: 'transparent',
		contain: 'paint',
		backgroundImage: gradient,
		backgroundSize: '100% 100%',
		backgroundRepeat: 'no-repeat',
	}),
})
