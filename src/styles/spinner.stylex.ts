import * as stylex from '@stylexjs/stylex'

import { motion, size } from './tokens.stylex'

// The Fluid Functionalism loading glyph (registry/radix/button.tsx, keyframes
// spinner-turn and spinner-breathe in app/globals.css): two arcs on one eased
// lap per second. They stretch while turning fast and shrink back into two
// dots as they settle. The offset moves half the growth so both ends move;
// the dashes sit at 25% and 75% of the path so neither crosses its start (a
// dash split there gets two extra caps and draws 1.5px too long); the 0.01
// dash (not 0) keeps Safari drawing the round caps as dots. The Button's
// loading state and the standalone Spinner draw the same glyph.
// The lap: `motion.spinnerDuration` (1s), read inside `stylex.create` so the
// vars module stays out of the runtime JS. Reduced motion slows it to twice
// the lap, as FF does.
const lap = () => motion.spinnerDuration
const lapReduced = () => `calc(${motion.spinnerDuration} * 2)`
const ease = 'cubic-bezier(0.65, 0, 0.35, 1)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const turn = stylex.keyframes({
	to: { transform: 'rotate(360deg)' },
})
const breathe = stylex.keyframes({
	'0%, 100%': { strokeDasharray: '0.01 49.99', strokeDashoffset: -25 },
	'50%': { strokeDasharray: '26 24', strokeDashoffset: -12 },
})

export const spinnerStyles = stylex.create({
	// FF sizes the box to the button height (h-9, compact h-7): the control
	// height of the density theme, the glyph centered at icon size in it.
	// `styles` may resize the box.
	root: {
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		verticalAlign: 'middle',
		width: size.control,
		height: size.control,
	},
	glyph: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
	},
	sized: (px: number) => ({ width: px, height: px }),
	// An explicit `size` is the glyph's box too.
	glyphFill: { width: '100%', height: '100%' },
	// The group the lap turns.
	turn: {
		transformOrigin: 'center',
		transformBox: 'fill-box',
		animationName: turn,
		animationDuration: { default: lap(), [reduced]: lapReduced() },
		animationTimingFunction: ease,
		animationIterationCount: 'infinite',
	},
	path: {
		strokeDasharray: '0.01 49.99',
		strokeDashoffset: -25,
		animationName: breathe,
		animationDuration: { default: lap(), [reduced]: lapReduced() },
		animationTimingFunction: ease,
		animationIterationCount: 'infinite',
	},
})
