import * as stylex from '@stylexjs/stylex'

import { colors, motion, size } from './tokens.stylex'

// Marquee in the Fluid look: content that scrolls past in a loop (logos,
// tickers). No UI SDK part: the loop is a CSS animation over the content and
// one copy of it, so the track moves by exactly one copy and starts over
// without a seam. Hovering or focusing inside pauses it; reduced motion holds
// it still at the start. The edges fade into the background with a mask on
// the root, which never takes focus itself.
//
// The duration is the app's (`duration`, seconds) or ten loop periods
// (`motion.loopDuration` × 10, 20s at the default tempo), so the review tempo
// slows it with the other loops.

const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'
const fade = (side: string) =>
	`linear-gradient(to ${side}, transparent, #000 32px, #000 calc(100% - 32px), transparent)`

const scroll = stylex.keyframes({
	from: { transform: 'translate3d(0, 0, 0)' },
	to: { transform: 'translate3d(-50%, 0, 0)' },
})
const scrollRtl = stylex.keyframes({
	from: { transform: 'translate3d(0, 0, 0)' },
	to: { transform: 'translate3d(50%, 0, 0)' },
})
const scrollVertical = stylex.keyframes({
	from: { transform: 'translate3d(0, 0, 0)' },
	to: { transform: 'translate3d(0, -50%, 0)' },
})

// Between items and between the copies: four control gaps (32px at the
// default density).
const gap = () => `calc(${size.gap} * 4)`

// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list.
const rtl = ':is([dir="rtl"] *)'

export const marqueeStyles = stylex.create({
	root: {
		position: 'relative',
		display: 'flex',
		overflow: 'hidden',
		minWidth: 0,
		color: colors.foreground,
		maskImage: { default: fade('right'), [forced]: 'none' },
	},
	rootVertical: {
		flexDirection: 'column',
		maskImage: { default: fade('bottom'), [forced]: 'none' },
	},
	// The track holds the content and its copy and moves by one of them.
	track: {
		display: 'flex',
		flexShrink: 0,
		width: 'max-content',
		animationName: { default: scroll, [rtl]: scrollRtl, [reduced]: 'none' },
		animationDuration: `calc(${motion.loopDuration} * 10)`,
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite',
		animationPlayState: {
			default: 'running',
			// Hovering (a fine pointer) or focusing anything inside pauses it.
			':is(:hover > *)': { default: null, [canHover]: 'paused' },
			':is(:focus-within > *)': 'paused',
		},
	},
	trackVertical: {
		flexDirection: 'column',
		width: 'auto',
		height: 'max-content',
		animationName: { default: scrollVertical, [reduced]: 'none' },
	},
	trackReverse: { animationDirection: 'reverse' },
	// Later styles replace the whole property, hover and focus included.
	trackPaused: { animationPlayState: 'paused' },
	trackKeepsGoing: { animationPlayState: 'running' },
	duration: (seconds: number) => ({ animationDuration: `${seconds}s` }),
	// One copy of the content: a row of items `gap` apart, with one gap at its
	// end so the seam between copies matches the gaps.
	content: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: gap(),
		paddingInlineEnd: gap(),
	},
	contentVertical: {
		flexDirection: 'column',
		paddingInlineEnd: 0,
		paddingBlockEnd: gap(),
	},
})
