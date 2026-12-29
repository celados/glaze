import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, size } from './tokens.stylex'

// Meter in the Fluid Functionalism look on UI SDK's Meter
// (docs/ui-sdk-migration/components/meter.md). FF has no meter; it shares the
// Progress capsule (CarouselDots' progress pill: a 6px capsule in the ink at
// 15%, a full-size fill in the solid ink slid in from the start, never scaled)
// and the Slider's label row (the value muted and tabular). A new reading
// slides the fill on the `moderate` spring, a CSS transition on `transform`.
//
// UI SDK's parts are siblings in the root (label, value, track); the root is a
// two-column grid, so the label and the value share the first row and the
// track spans the next. Every value is UI SDK's `--meter-value` (on the root,
// inherited); there are no state attributes. No JavaScript motion.

const full = 'calc(infinity * 1px)'
const track = () => `color-mix(in oklab, ${colors.foreground}, transparent 85%)`
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list.
const rtl = ':is([dir="rtl"] *)'
const forced = '@media (forced-colors: active)'
const reduced = '@media (prefers-reduced-motion: reduce)'

// A `translate` percentage is the fill's own size, which is the track's: the
// full-size pill moves by the share it leaves out.
const slide = () => 'translateX(calc(var(--meter-value, 0%) - 100%))'
const slideRtl = () => 'translateX(calc(100% - var(--meter-value, 0%)))'

export const meterStyles = stylex.create({
	/** UI SDK's root, the `meter`: label and value, then the capsule. */
	root: {
		display: 'grid',
		gridTemplateColumns: 'minmax(0, 1fr) auto',
		alignItems: 'baseline',
		columnGap: size.gap,
		rowGap: 8,
		minWidth: 0,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	label: {
		gridColumn: '1',
		color: colors.foreground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
	},
	value: {
		gridColumn: '2',
		color: colors.mutedForeground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'end',
	},
	track: {
		gridColumn: '1 / -1',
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
	// The fill is the full track; UI SDK's inline `width` (the reading) is held
	// at the track's width by the min and max, and the transform slides it.
	indicator: {
		position: 'absolute',
		insetBlock: 0,
		insetInlineStart: 0,
		borderRadius: full,
		backgroundColor: {
			default: stylex.firstThatWorks(
				brand.mark,
				brand.primary,
				colors.foreground,
			),
			[forced]: 'Highlight',
		},
		minWidth: '100%',
		maxWidth: '100%',
		transform: { default: slide(), [rtl]: slideRtl() },
		willChange: 'transform',
		// Interruptible: a transition retargets from wherever the fill is.
		transitionProperty: { default: 'transform', [reduced]: 'none' },
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
})
