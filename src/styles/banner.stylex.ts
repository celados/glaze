import * as stylex from '@stylexjs/stylex'

import { bannerVars as v } from './banner-vars.stylex'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
	zIndex,
} from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Fluid Functionalism Banner (registry/default/banner.tsx): a status message
// built from parts. One status color per banner; it lands in one place at a
// time: `low` is a neutral overlay behind the text with only the glyph colored,
// `high` a light wash of the status color. Text stays on the foreground ramp.
// The parts sit on one grid, so their placement is pure CSS: actions trail the
// title on a title-only banner and drop under the text when there is a
// description or the banner is narrower than 24rem (Tailwind's `@max-sm`).
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'
const mix = (color: string, amount: string) =>
	`color-mix(in oklab, ${color} ${amount}, transparent)`

const narrow = '@container banner (width < 24rem)'

// Open and closed are states of the host (`inert` while closed), and
// every change between them is a CSS transition: the row's track runs between
// 1fr and 0fr, a closed banner keeps its DOM, collapsed, hidden and inert.
// Appearing, the row opens on twice the moderate spring and the banner fades
// in and grows on the slow spring a fast tier later; dismissing, the row
// closes over twice the moderate exit and the banner shrinks toward 60% and
// fades within its first half, so it is gone before the row cuts it. A fixed
// bar slides with its row instead of shrinking. Reduced motion keeps the fades
// and snaps the row (after the fade, when closing).

/** On the host: the banner inside reads its closed state. */
export const bannerHostMarker = stylex.defineMarker()

const reduced = '@media (prefers-reduced-motion: reduce)'
const closed = ':is([inert])'
const easeInOut = 'cubic-bezier(0.42, 0, 0.58, 1)'
// Token reads stay inside functions called in `stylex.create`.
const rowIn = () => `calc(${motion.moderateSpringDuration} * 2)`
const rowOut = () => `calc(${motion.moderateExit} * 2s)`
const fadeOut = () => `calc(${motion.moderateExit} * 1s)`
const fastExit = () => `calc(${motion.fastExit} * 1s)`

export const bannerStyles = stylex.create({
	host: {
		display: 'grid',
		width: '100%',
		gridTemplateRows: { default: '1fr', [closed]: '0fr' },
		// Open, the slow spring's overshoot may show past the row.
		overflow: { default: 'visible', [closed]: 'hidden' },
		visibility: { default: 'visible', [closed]: 'hidden' },
		// The gap a flex or grid column puts beside the banner, given back while
		// closed (`attachBannerMotion` measures it into `--banner-gap`).
		marginBottom: {
			default: 0,
			[closed]: 'calc(-1 * var(--banner-gap, 0px))',
		},
		transitionProperty: 'grid-template-rows, margin-bottom, visibility',
		transitionDuration: {
			default: rowIn(),
			[closed]: rowOut(),
			[reduced]: '0s',
		},
		transitionTimingFunction: {
			default: motion.moderateSpringEasing,
			[closed]: easeInOut,
		},
		transitionDelay: {
			default: '0s',
			[reduced]: { default: '0s', [closed]: fastExit() },
		},
	},
	hostFixed: {
		position: 'sticky',
		top: 0,
		zIndex: zIndex.sticky,
		overflow: 'hidden',
	},
	item: { minHeight: 0 },
	/** The banner's wrapper: it fades and grows (inline) or slides (fixed). */
	shell: {
		transformOrigin: 'top',
		opacity: {
			default: 1,
			[stylex.when.ancestor(closed, bannerHostMarker)]: 0,
		},
		transform: {
			default: 'none',
			[stylex.when.ancestor(closed, bannerHostMarker)]: 'scale(0.6)',
			[reduced]: 'none',
		},
		// A closing banner cannot be hit twice.
		pointerEvents: {
			default: 'auto',
			[stylex.when.ancestor(closed, bannerHostMarker)]: 'none',
		},
		transitionProperty: 'opacity, transform',
		transitionDuration: {
			default: motion.slowSpringDuration,
			[stylex.when.ancestor(closed, bannerHostMarker)]: fadeOut(),
			[reduced]: {
				default: motion.fastSpringDuration,
				[stylex.when.ancestor(closed, bannerHostMarker)]: fastExit(),
			},
		},
		transitionTimingFunction: {
			default: motion.slowSpringEasing,
			[stylex.when.ancestor(closed, bannerHostMarker)]: easeInOut,
			[reduced]: {
				default: motion.fastSpringEasing,
				[stylex.when.ancestor(closed, bannerHostMarker)]: 'ease-out',
			},
		},
		transitionDelay: {
			default: motion.fastDuration,
			[stylex.when.ancestor(closed, bannerHostMarker)]: '0s',
			[reduced]: '0s',
		},
	},
	/** A full-bleed bar slides up out of its closing row, on the row's curve. */
	shellFixed: {
		transform: {
			default: 'none',
			[stylex.when.ancestor(closed, bannerHostMarker)]: 'translateY(-100%)',
			[reduced]: 'none',
		},
		transitionDuration: {
			default: rowIn(),
			[stylex.when.ancestor(closed, bannerHostMarker)]: rowOut(),
			[reduced]: {
				default: motion.fastSpringDuration,
				[stylex.when.ancestor(closed, bannerHostMarker)]: fastExit(),
			},
		},
		transitionTimingFunction: {
			default: motion.moderateSpringEasing,
			[stylex.when.ancestor(closed, bannerHostMarker)]: easeInOut,
			[reduced]: {
				default: motion.fastSpringEasing,
				[stylex.when.ancestor(closed, bannerHostMarker)]: 'ease-out',
			},
		},
		transitionDelay: '0s',
	},
	body: {
		boxSizing: 'border-box',
		position: 'relative',
		display: 'grid',
		width: '100%',
		gridTemplateColumns: 'auto minmax(0, 1fr) auto auto',
		alignItems: 'center',
		padding: size.cardPad,
		containerType: 'inline-size',
		containerName: 'banner',
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
		backgroundImage: `linear-gradient(${v.fill}, ${v.fill})`,
	},
	// A fixed bar runs edge to edge: square corners, no frame, and it stays
	// opaque over the page scrolling under it.
	// With a description the glyph and dismiss hold to the title line instead of
	// centring on the whole block.
	withDescription: { alignItems: 'start' },
	inline: { borderRadius: shape.container },
	fixed: { backgroundColor: colors.background },
	// The status color: default is the foreground, so a neutral banner reads as
	// ink; a status or `color` sets the brand roles on the banner (src/styles/
	// color.ts), so the glyph takes the solid fill (FF's own status color
	// unthemed) and the wash the scale's soft tint.
	toneDefault: { [v.tone]: colors.foreground },
	toneColor: { [v.tone]: brand.primary },
	// Both fills are translucent, so the banner takes on the surface under it.
	// Grey reads darker than a hue at the same mix: the neutral wash is 8%.
	fillLow: { [v.fill]: colors.hover },
	fillHigh: { [v.fill]: brand.soft },
	fillHighNeutral: { [v.fill]: mix(v.tone, '8%') },
	// One title line tall, so the glyph lines up with the first line whether it
	// centres or tops.
	glyph: {
		gridColumnStart: 1,
		gridRowStart: 1,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		marginInlineEnd: size.cardGap,
		height: size.bannerLine,
		color: v.tone,
	},
	glyphSvg: {
		display: 'block',
		flexShrink: 0,
		width: size.bannerIcon,
		height: size.bannerIcon,
	},
	glyphStroke: { stroke: colors.background },
	dismiss: {
		boxSizing: 'border-box',
		gridColumnStart: 4,
		gridRowStart: 1,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 28,
		height: 28,
		margin: 0,
		// Pulled into the padding so the glyph, not the 28px box, sits on the
		// title line and the inset edge.
		marginBlock: `calc(-1 * ${size.bannerPull})`,
		marginInlineEnd: -6,
		marginInlineStart: size.bannerDismissGap,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	dismissIcon: {
		display: 'block',
		width: size.dismissIcon,
		height: size.dismissIcon,
	},
	title: {
		gridColumnStart: 2,
		gridRowStart: 1,
		minWidth: 0,
		margin: 0,
		color: colors.foreground,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		fontVariationSettings: font.semibold,
		// FF's base layer: `p { text-wrap: pretty }`.
		textWrap: 'pretty',
	},
	description: {
		gridColumnStart: 2,
		gridRowStart: 2,
		minWidth: 0,
		margin: 0,
		marginTop: 2,
		// Foreground, like the title: the muted grey drops under 4.5:1 on the
		// tinted and neutral fills, and the title stands apart by its weight.
		color: colors.foreground,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		textWrap: 'pretty',
	},
	// Trailing on the title row (pulled into the padding so a 28px button does
	// not grow a one-line banner); under the text, aligned with the title, when
	// there is a description or the banner is narrower than 24rem.
	actions: {
		gridColumnStart: { default: 3, [narrow]: 2 },
		gridRowStart: { default: 1, [narrow]: 3 },
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 8,
		marginBlock: {
			default: `calc(-1 * ${size.bannerPull})`,
			[narrow]: 0,
		},
		marginInlineStart: { default: size.cardGap, [narrow]: 0 },
		marginTop: { default: null, [narrow]: size.bannerActionsGap },
	},
	// With a description the actions drop under the text.
	actionsUnder: {
		gridColumnStart: 2,
		gridRowStart: 3,
		marginBlock: 0,
		marginInlineStart: 0,
		marginTop: size.bannerActionsGap,
	},
	// Where each variant sits, whatever order the actions are written in.
	// Trailing the title, the strongest action goes last, at the edge: ghost,
	// secondary, primary. Under the text it leads: primary, secondary, ghost.
	orderPrimary: { order: { default: 3, [narrow]: 1 } },
	orderPrimaryUnder: { order: 1 },
	orderSecondary: { order: 2 },
	orderGhostUnder: { order: 3 },
	orderGhost: {
		order: { default: 1, [narrow]: 3 },
		// Ghost text is foreground like the rest, which holds 4.5:1 on every
		// banner fill.
		color: colors.foreground,
	},
})
