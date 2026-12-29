import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, size } from './tokens.stylex'

// Progress in the Fluid Functionalism look on UI SDK's Progress
// (docs/ui-sdk-migration/components/progress.md). FF has no progress
// primitive; the parts it is derived from:
//
// - Bar: CarouselDots' progress pill (registry/default/carousel-dots.tsx): a
//   6px capsule in the ink at 15% with a full-width fill in the solid ink (the
//   Button primary's fill), slid in from the start (never scaled). A value
//   change slides it on the `moderate` spring, a CSS transition on `transform`.
// - Circle: Button's loading glyph (registry/radix/button.tsx, the Spinner
//   primitive): the control-height box of the density theme, round caps, and,
//   while indeterminate, the glyph's 2s travel with its 15%–40% dash breathing.
// - Label and value: the Slider's label row (13px, the value muted and
//   tabular).
//
// Every state is a selector on UI SDK's attributes (`data-indeterminate`) and
// its `--progress-value` variable; the orientation, the inline row and the
// circle are Glaze's own props, applied as classes. No JavaScript motion.

const full = 'calc(infinity * 1px)'
const track = () => `color-mix(in oklab, ${colors.foreground}, transparent 85%)`
const fill = () => colors.foreground
const indeterminate = ':is([data-indeterminate])'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list under
// Glaze's targets, which a `dir="rtl"` attribute never matches.
const rtl = ':is([dir="rtl"] *)'
// Forced colors (Windows contrast themes) replace author colors, which would
// leave the fill and the track one color: there the track is outlined and the
// fill is the system highlight.
const forced = '@media (forced-colors: active)'
const reduced = '@media (prefers-reduced-motion: reduce)'

// UI SDK's `--progress-value` (on the root, inherited) is where the value sits,
// as a percentage like `40%`. A `translate` percentage is the fill's own size,
// which is the track's: the full-size pill moves by the remaining share.
const slide = () => 'translateX(calc(var(--progress-value, 0%) - 100%))'
const slideRtl = () => 'translateX(calc(100% - var(--progress-value, 0%)))'
const rise = () => 'translateY(calc(100% - var(--progress-value, 0%)))'

// The indeterminate loops: the rhythm of FF's old loading glyph, 2s (travel)
// and 4s (dash breathing); the sweep and the reduced-motion pulse take the 2s
// (`motion.loopDuration`, `motion.loopBreathDuration`; the review tempo slows
// them with the tiers).
const loop = () => motion.loopDuration
const breath = () => motion.loopBreathDuration

// Indeterminate bar: a 40%-wide pill crossing the track with the spinner's ease.
const sweep = stylex.keyframes({
	from: { transform: 'translateX(-100%)' },
	to: { transform: 'translateX(250%)' },
})
const sweepRtl = stylex.keyframes({
	from: { transform: 'translateX(100%)' },
	to: { transform: 'translateX(-250%)' },
})
const sweepVertical = stylex.keyframes({
	from: { transform: 'translateY(250%)' },
	to: { transform: 'translateY(-100%)' },
})
// Indeterminate circle: the spinner's travel and dash breathing on a ring.
const spin = stylex.keyframes({ to: { rotate: '360deg' } })
const breathe = stylex.keyframes({
	'0%, 100%': { strokeDasharray: '15 85' },
	'50%': { strokeDasharray: '40 60' },
})
// Reduced motion keeps a fade where the others travel.
const pulse = stylex.keyframes({ '50%': { opacity: 0.4 } })

export const progressStyles = stylex.create({
	/** UI SDK's root, the `progressbar`: label, bar or ring, and value. */
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	// `orientation="vertical"`: the capsule stands up between label and value.
	rootVertical: { alignItems: 'center' },
	// A circle with its label beside it, not above.
	rootInline: { flexDirection: 'row', alignItems: 'center' },
	label: {
		color: colors.foreground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
	},
	value: {
		color: colors.mutedForeground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariantNumeric: 'tabular-nums',
	},

	track: {
		position: 'relative',
		display: 'block',
		boxSizing: 'border-box',
		width: '100%',
		height: 6,
		overflow: 'hidden',
		borderRadius: full,
		backgroundColor: { default: track(), [forced]: 'Canvas' },
		outlineStyle: { default: null, [forced]: 'solid' },
		outlineWidth: { default: null, [forced]: '1px' },
		outlineOffset: { default: null, [forced]: '-1px' },
		outlineColor: { default: null, [forced]: 'CanvasText' },
	},
	trackVertical: { width: 6, height: 'auto', minHeight: 96, flexGrow: 1 },
	// The fill is the full track; UI SDK's inline `width` (the value) is held
	// at the track's width by the min and max, and the transform slides it.
	indicator: {
		position: 'absolute',
		inset: 0,
		borderRadius: full,
		backgroundColor: {
			default: stylex.firstThatWorks(brand.mark, brand.primary, fill()),
			[forced]: 'Highlight',
		},
		transform: {
			default: slide(),
			[rtl]: slideRtl(),
			// The sweep moves it; reduced motion leaves it where it rests.
			[indeterminate]: 'none',
		},
		willChange: 'transform',
		// Interruptible: a transition retargets from wherever the fill is.
		transitionProperty: { default: 'transform', [reduced]: 'none' },
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
		insetInlineEnd: { default: null, [indeterminate]: 'auto' },
		width: { default: null, [indeterminate]: '40%' },
		minWidth: { default: '100%', [indeterminate]: '40%' },
		maxWidth: { default: '100%', [indeterminate]: '40%' },
		// Reduced motion: the pill rests 30% in and pulses. (UI SDK's inline
		// `inset-inline-start: 0` is only there while a value is set.)
		insetInlineStart: {
			default: null,
			[indeterminate]: { default: 0, [reduced]: '30%' },
		},
		animationName: {
			default: null,
			[indeterminate]: {
				default: sweep,
				[rtl]: sweepRtl,
				[reduced]: pulse,
			},
		},
		animationDuration: { default: null, [indeterminate]: loop() },
		animationTimingFunction: { default: null, [indeterminate]: 'ease-in-out' },
		animationIterationCount: { default: null, [indeterminate]: 'infinite' },
	},
	// Vertical: the full-height pill rises from the bottom.
	indicatorVertical: {
		transform: { default: rise(), [indeterminate]: 'none' },
		width: { default: null, [indeterminate]: null },
		minWidth: '100%',
		maxWidth: '100%',
		insetInlineStart: { default: null, [indeterminate]: null },
		insetInlineEnd: { default: null, [indeterminate]: null },
		height: { default: null, [indeterminate]: '40%' },
		bottom: { default: null, [indeterminate]: 'auto' },
		top: { default: null, [indeterminate]: { default: 0, [reduced]: '30%' } },
		animationName: {
			default: null,
			[indeterminate]: { default: sweepVertical, [reduced]: pulse },
		},
	},

	// The polite status node beside the root, read by screen readers only.
	status: {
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

	// The circle: a track box on the Spinner's box, holding the svg ring.
	circle: {
		position: 'relative',
		display: 'block',
		flexShrink: 0,
		// The svg and its circles are sized from these.
		'--size': size.control,
		'--thickness': '3px',
		width: 'var(--size)',
		height: 'var(--size)',
	},
	svg: {
		display: 'block',
		overflow: 'visible',
		width: 'var(--size)',
		height: 'var(--size)',
	},
	ring: {
		'--radius': 'calc(var(--size) / 2 - var(--thickness) / 2)',
		cx: 'calc(var(--size) / 2)',
		cy: 'calc(var(--size) / 2)',
		r: 'var(--radius)',
		fill: 'transparent',
		strokeWidth: 'var(--thickness)',
	},
	ringTrack: { stroke: { default: track(), [forced]: 'GrayText' } },
	// The arc, on UI SDK's indicator: its dash pattern is in hundredths of the
	// ring (`pathLength="100"`), from the top, clockwise.
	arc: {
		stroke: {
			default: stylex.firstThatWorks(brand.mark, brand.primary, fill()),
			[forced]: 'Highlight',
		},
		strokeLinecap: 'round',
		transformOrigin: 'center',
		transform: 'rotate(-90deg)',
		strokeDasharray: { default: '100 100', [indeterminate]: '15 85' },
		strokeDashoffset: {
			default: 'calc(100 - var(--progress, 0))',
			[indeterminate]: 0,
		},
		transitionProperty: { default: 'stroke-dashoffset', [reduced]: 'none' },
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
		animationName: {
			default: null,
			[indeterminate]: { default: `${spin}, ${breathe}`, [reduced]: pulse },
		},
		animationDuration: {
			default: null,
			[indeterminate]: {
				default: `${loop()}, ${breath()}`,
				[reduced]: loop(),
			},
		},
		animationTimingFunction: {
			default: null,
			[indeterminate]: {
				default: 'linear, ease-in-out',
				[reduced]: 'ease-in-out',
			},
		},
		animationIterationCount: { default: null, [indeterminate]: 'infinite' },
	},
	// The value as a number from 0 to 100, from UI SDK's state: a dash offset
	// cannot take `--progress-value`'s percentage (an SVG length percentage is
	// of the viewport's diagonal, not of the path).
	arcValue: (percent: number) => ({ '--progress': String(percent) }),
	// An empty ring shows no arc (its round caps would draw a dot).
	arcEmpty: { opacity: 0 },
	sized: (px: number) => ({ '--size': `${px}px` }),
	thickness: (px: number) => ({ '--thickness': `${px}px` }),
})
