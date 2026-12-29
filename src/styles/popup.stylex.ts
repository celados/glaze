import * as stylex from '@stylexjs/stylex'

import { font, motion } from './tokens.stylex'

// The Fluid popup motion in CSS, for UI SDK popup content (Popover first; Menu,
// Select and the other anchored popups next). FF popupMotionClass: the panel
// unfolds from the side it opens on (opacity 0 → 1, a 4px slide toward its
// anchor's far side, scaleY 0.96 → 1) on the enter spring, and leaves on the
// matching exit tween (ease-out). UI SDK owns presence: it sets
// `data-starting-style` for the first frame and `data-ending-style` while it
// exits, waits for the transitions that exist when it closes, then unmounts
// (docs/ui-sdk-migration/spikes/S1-presence.md). So this selects only on those
// attributes and `data-side`, and needs no JavaScript.
//
// The enter is the tier's `motion.<tier>SpringDuration` / `<tier>SpringEasing`
// (the spring as `linear()`) and the exit its `motion.<tier>Exit` tween, all
// from the one motion token group, so a theme that retunes the tier
// (`motionTheme()`) retunes both. Reduced motion keeps the fade and drops the
// slide and scale, as the motion tween did.
//
// Only the floating presentation (`data-presentation="popover"`) moves this
// way. A popup that presents as a sheet (`presentation="sheet"`, or `"auto"` on
// a small touch screen) is moved, swiped and dimmed by UI SDK, which the
// floating pose and transitions would fight (its docs: "leave its translation
// alone").

const floating = ':is([data-presentation="popover"])'
const hidden =
	':is([data-presentation="popover"]):is([data-starting-style], [data-ending-style])'
const hiddenAbove =
	':is([data-presentation="popover"]):is([data-starting-style], [data-ending-style]):is([data-side="top"])'
const hiddenBeside =
	':is([data-presentation="popover"]):is([data-starting-style], [data-ending-style]):is([data-side="left"], [data-side="right"])'
const exiting = ':is([data-presentation="popover"]):is([data-ending-style])'
const sheet = ':is([data-presentation="sheet"])'
const reduced = '@media (prefers-reduced-motion: reduce)'

/**
 * UI SDK renders popup content in place (the top layer paints it above the
 * page; there is no portal), so it inherits text properties from wherever the
 * root sits: a toolbar's `white-space: nowrap`, a centered cell, an uppercase
 * label. The panel starts from the defaults a portaled panel had.
 */
export const popupStyles = stylex.create({
	inPlace: {
		textAlign: 'start',
		whiteSpace: 'normal',
		letterSpacing: 'normal',
		textTransform: 'none',
		textIndent: 0,
		fontStyle: 'normal',
		fontWeight: 'normal',
		fontVariationSettings: font.normal,
	},
	/**
	 * The panel's size per presentation, after the surface recipe (it replaces
	 * the surface's own max width and height). Floating: at most 320px and the
	 * room UI SDK measured beside the anchor. As a sheet: the full width of UI
	 * SDK's sheet viewport, as tall as its content up to 85% of the visible
	 * viewport (the mobile drawer's sheet), bottom corners square, clear of the
	 * bottom safe area. UI SDK positions, moves and swipes the sheet.
	 */
	presentation: {
		maxWidth: {
			default: null,
			[floating]: 'min(320px, var(--available-width, 100vw))',
			[sheet]: 'none',
		},
		maxHeight: {
			default: null,
			[floating]: 'var(--available-height)',
			[sheet]: 'calc(0.85 * var(--visual-viewport-height, 100dvh))',
		},
		width: { default: null, [sheet]: '100%' },
		borderBottomLeftRadius: { default: null, [sheet]: 0 },
		borderBottomRightRadius: { default: null, [sheet]: 0 },
		paddingBottom: {
			default: null,
			[sheet]: 'env(safe-area-inset-bottom, 0px)',
		},
	},
})

export const popupMotionStyles = stylex.create({
	/** The `moderate` tier: Popover, Menu, Select (FF dropdown and popover). */
	moderate: {
		// The point on the anchor the panel opens from (UI SDK writes it from the
		// resolved side and alignment); `top` until the first placement.
		transformOrigin: {
			default: null,
			[floating]: 'var(--transform-origin, top)',
		},
		transitionProperty: { default: null, [floating]: 'opacity, transform' },
		transitionDuration: {
			default: null,
			[floating]: motion.moderateSpringDuration,
			[exiting]: `calc(${motion.moderateExit} * 1s)`,
		},
		transitionTimingFunction: {
			default: null,
			[floating]: motion.moderateSpringEasing,
			[exiting]: 'ease-out',
		},
		opacity: { default: null, [hidden]: 0 },
		transform: {
			default: null,
			// Below its anchor it starts 4px up, above it 4px down, beside it no
			// slide: it always travels away from the anchor.
			[hidden]: { default: 'translateY(-4px) scaleY(0.96)', [reduced]: 'none' },
			[hiddenAbove]: {
				default: 'translateY(4px) scaleY(0.96)',
				[reduced]: 'none',
			},
			[hiddenBeside]: { default: 'scaleY(0.96)', [reduced]: 'none' },
		},
	},
})

// Anchored popups that never present as a sheet (HoverCard, Tooltip): the same
// pose, keyed on UI SDK's presence attributes and `data-side` alone, since
// their content carries no `data-presentation`.
const anchoredHidden = ':is([data-starting-style], [data-ending-style])'
const anchoredHiddenAbove =
	':is([data-starting-style], [data-ending-style]):is([data-side="top"])'
const anchoredHiddenBeside =
	':is([data-starting-style], [data-ending-style]):is([data-side="left"], [data-side="right"])'
const anchoredExiting = ':is([data-ending-style])'
// A tooltip that opened at once, because another was open a moment ago, skips
// its enter (UI SDK's `data-instant`): moving along a toolbar reads as one
// label that follows the pointer.
const instant = ':is([data-instant])'

export const anchoredMotionStyles = stylex.create({
	/** The `moderate` tier: HoverCard (FF popover). */
	moderate: {
		transformOrigin: 'var(--transform-origin, top)',
		transitionProperty: 'opacity, transform',
		transitionDuration: {
			default: motion.moderateSpringDuration,
			[anchoredExiting]: `calc(${motion.moderateExit} * 1s)`,
		},
		transitionTimingFunction: {
			default: motion.moderateSpringEasing,
			[anchoredExiting]: 'ease-out',
		},
		opacity: { default: null, [anchoredHidden]: 0 },
		transform: {
			default: null,
			[anchoredHidden]: {
				default: 'translateY(-4px) scaleY(0.96)',
				[reduced]: 'none',
			},
			[anchoredHiddenAbove]: {
				default: 'translateY(4px) scaleY(0.96)',
				[reduced]: 'none',
			},
			[anchoredHiddenBeside]: { default: 'scaleY(0.96)', [reduced]: 'none' },
		},
	},
	/** The `fast` tier: Tooltip (a fade and a small scale from its anchor). */
	fast: {
		transformOrigin: 'var(--transform-origin, bottom)',
		transitionProperty: 'opacity, transform',
		transitionDuration: {
			default: motion.fastSpringDuration,
			[anchoredExiting]: `calc(${motion.fastExit} * 1s)`,
			[instant]: '0s',
		},
		transitionTimingFunction: {
			default: motion.fastSpringEasing,
			[anchoredExiting]: 'ease-out',
		},
		opacity: { default: null, [anchoredHidden]: 0 },
		transform: {
			default: null,
			[anchoredHidden]: { default: 'scale(0.96)', [reduced]: 'none' },
		},
	},
})
