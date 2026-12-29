import { colors, fixed, motion, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// Styles for Tour (index.tsx), restored from the deleted
// src/styles/tour.stylex.ts (0b602f58^). Fluid Functionalism has no tour; each
// part is the FF part nearest to it, as before:
// - the step card is the Popover's panel (`@celados/glaze/stylex/popover`,
//   FF ColorPickerPopover): two surface levels up with the level-3 shadow, the
//   container radius and the 12px inset, 320px wide. A target step is UI SDK's
//   Popover and unfolds from the side it opens on (the popover's own motion);
//   a dialog step is UI SDK's Dialog, centered, and plays the same `moderate`
//   enter and exit here;
// - the scrim is the dialog's (`colors.scrim`, fading on the `slow` tier), cut
//   out around the target, with a hairline marking the target's edge;
// - the ✕ is the dialog's ghost compact ✕ (`dialogStyle().close()`), the
//   actions are Buttons;
// - the step dots are CarouselDots' bars: 6px dots on the ink at 15%, the
//   current one a 24px pill on the ink at 40%.

const full = 'calc(infinity * 1px)'
const track = () => `color-mix(in oklab, ${colors.foreground}, transparent 85%)`
const fill = () => `color-mix(in oklab, ${colors.foreground}, transparent 60%)`
const hairline = () =>
	`0 0 0 1px color-mix(in oklab, ${fixed.white} 50%, transparent)`
const reduced = '@media (prefers-reduced-motion: reduce)'
const open = ':is([data-open])'
const dialogKind = ':is([data-kind="dialog"])'
const hidden = ':is([data-starting-style], [data-ending-style])'
const exiting = ':is([data-ending-style])'

export const tourStyles = stylex.create({
	// The scrim and the cut-out in one box: the box sits on the target and its
	// spread shadow covers the rest of the window, so the target shows through.
	// On a dialog step the box shrinks to the window's center and the shadow is
	// the whole scrim. It is a manual popover, in the top layer while a tour
	// runs (so no stacking context of the page paints over it, and every card,
	// opened after it, sits above it), and fades on the `slow` tier while
	// `data-open` comes and goes; the tour hides the popover once the fade-out
	// ends. The UA popover's box (margin, border, padding, canvas, centering)
	// is reset.
	spotlight: {
		position: 'fixed',
		inset: 'auto',
		top: 'var(--tour-y, 50vh)',
		left: 'var(--tour-x, 50vw)',
		boxSizing: 'border-box',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		overflow: 'visible',
		width: 'var(--tour-w, 0px)',
		height: 'var(--tour-h, 0px)',
		// Zag's spotlight radius (4px), as the old tour drew it.
		borderRadius: 4,
		boxShadow: {
			default: `${hairline()}, 0 0 0 200vmax ${colors.scrim}`,
			[dialogKind]: `0 0 0 200vmax ${colors.scrim}`,
		},
		pointerEvents: 'none',
		opacity: { default: 0, [open]: 1 },
		visibility: { default: 'hidden', [open]: 'visible' },
		transitionProperty: 'opacity, visibility',
		transitionDuration: {
			default: `calc(${motion.slowExit} * 1s), 0s`,
			[open]: `${motion.slowSpringDuration}, 0s`,
		},
		transitionDelay: {
			default: `0s, calc(${motion.slowExit} * 1s)`,
			[open]: '0s, 0s',
		},
		transitionTimingFunction: {
			default: 'ease-out',
			[open]: motion.slowSpringEasing,
		},
	},
	// The card, after the popover panel's own styles: a fixed 320px, never
	// wider than the window.
	card: {
		width: 320,
		maxWidth: 'calc(100vw - 32px)',
	},
	// A dialog step: the same card, centered in the window (UI SDK zeroes the
	// UA popover's centering), with the popover's `moderate` enter and exit
	// (the popover's own motion keys on `data-presentation="popover"`, which a
	// dialog never carries).
	dialogCard: {
		position: 'fixed',
		inset: 0,
		margin: 'auto',
		height: 'fit-content',
		maxHeight: 'calc(var(--visual-viewport-height, 100dvh) - 32px)',
		padding: 0,
		borderWidth: 0,
		transformOrigin: 'center',
		transitionProperty: 'opacity, transform',
		transitionDuration: {
			default: motion.moderateSpringDuration,
			[exiting]: `calc(${motion.moderateExit} * 1s)`,
		},
		transitionTimingFunction: {
			default: motion.moderateSpringEasing,
			[exiting]: 'ease-out',
		},
		opacity: { default: null, [hidden]: 0 },
		transform: {
			default: null,
			[hidden]: { default: 'scaleY(0.96)', [reduced]: 'none' },
		},
	},
	// Room for the ✕ beside the first line.
	title: { paddingInlineEnd: 28 },
	close: { position: 'absolute', right: 8, top: 8 },
	progressText: {
		margin: 0,
		fontSize: size.caption,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	control: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		marginTop: 12,
	},
	actions: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		marginInlineStart: 'auto',
	},
	dots: { display: 'flex', alignItems: 'center', gap: 6 },
	// The current step's dot carries `data-current` (a local condition inside
	// `stylex.attrs` does not compile).
	dot: {
		display: 'block',
		width: { default: 6, ':is([data-current])': 24 },
		height: 6,
		borderRadius: full,
		backgroundColor: { default: track(), ':is([data-current])': fill() },
		transitionProperty: 'width, background-color',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
	},
})
