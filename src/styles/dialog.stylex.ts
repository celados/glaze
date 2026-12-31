import * as stylex from '@stylexjs/stylex'

import { colors, font, motion, shape, size } from './tokens.stylex'

// The Fluid dialog panel on UI SDK's Dialog and AlertDialog
// (docs/ui-sdk-migration/components/dialog.md). UI SDK renders the content and
// the backdrop as `popover="manual"` elements in the top layer, in place, and
// gives them no geometry: the panel is centered here, the backdrop covers the
// viewport. UI SDK owns presence (`data-starting-style` for the first frame,
// `data-ending-style` while it leaves), so enter and exit are CSS transitions
// on those attributes, both on the `slow` motion tier: the backdrop fades with
// the panel and is gone when the panel is, never before it.
//
// A Dialog can present as a sheet (`data-presentation="sheet"`): UI SDK then
// places, moves and swipes it in a viewport of its own, so the centering, the
// pose and the transitions below apply only while it does not. An AlertDialog
// carries no `data-presentation` (it never presents as a sheet), hence
// `:not([data-presentation="sheet"])` rather than `="dialog"`.

const centered = ':not([data-presentation="sheet"])'
const hidden =
	':not([data-presentation="sheet"]):is([data-starting-style], [data-ending-style])'
const exiting = ':not([data-presentation="sheet"]):is([data-ending-style])'
const sheet = ':is([data-presentation="sheet"])'
const backdropHidden = ':is([data-starting-style], [data-ending-style])'
const backdropExiting = ':is([data-ending-style])'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'

export const dialogStyles = stylex.create({
	backdrop: {
		// The whole window: a modal's scroll lock keeps the scrollbar's gutter,
		// which `inset: 0` would leave uncovered.
		position: 'fixed',
		top: 0,
		left: 0,
		width: '100vw',
		height: '100dvh',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: colors.scrim,
		opacity: { default: 1, [backdropHidden]: 0 },
		transitionProperty: 'opacity',
		transitionDuration: {
			default: motion.slowSpringDuration,
			[backdropExiting]: `calc(${motion.slowExit} * 1s)`,
		},
		transitionTimingFunction: {
			default: motion.slowSpringEasing,
			[backdropExiting]: 'ease-out',
		},
	},
	panel: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		// Centered in the viewport the content's popover covers (UI SDK zeroes
		// the UA popover's centering).
		position: { default: null, [centered]: 'fixed' },
		inset: { default: null, [centered]: 0 },
		margin: { default: null, [centered]: 'auto' },
		height: { default: null, [centered]: 'fit-content' },
		maxWidth: { default: null, [centered]: 'calc(100vw - 32px)' },
		// UI SDK writes the visible viewport's height on the content (above an
		// on-screen keyboard) while it is not a sheet.
		maxHeight: {
			default: null,
			[centered]: 'calc(var(--visual-viewport-height, 100dvh) - 32px)',
			[sheet]: 'calc(0.85 * var(--visual-viewport-height, 100dvh))',
		},
		overflow: 'hidden',
		padding: 0,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		// FF's DialogContent: the container radius (12 rounded, 24 pill, 1 sharp).
		borderRadius: shape.container,
		borderBottomLeftRadius: { default: null, [sheet]: 0 },
		borderBottomRightRadius: { default: null, [sheet]: 0 },
		paddingBottom: {
			default: null,
			[sheet]: 'env(safe-area-inset-bottom, 0px)',
		},
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		// UI SDK renders the panel in place: it starts from the text defaults a
		// portaled panel had, whatever its trigger sits in.
		textAlign: 'start',
		whiteSpace: 'normal',
		letterSpacing: 'normal',
		textTransform: 'none',
		fontStyle: 'normal',
		fontWeight: 'normal',
		fontVariationSettings: font.normal,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the panel takes programmatic focus only (a touch open, `initialFocus="content"`)
		outline: 'none',
	},
	sm: { width: { default: size.dialogSm, [sheet]: '100%' } },
	lg: { width: { default: size.dialogLg, [sheet]: '100%' } },
	xl: { width: { default: size.dialogXl, [sheet]: '100%' } },
	// The `slow` tier: a fade and a scale from 0.97, in place (no rise or drop),
	// on the enter spring, the exit tween out. Reduced motion keeps the fade.
	motion: {
		transitionProperty: { default: null, [centered]: 'opacity, transform' },
		transitionDuration: {
			default: null,
			[centered]: motion.slowSpringDuration,
			[exiting]: `calc(${motion.slowExit} * 1s)`,
		},
		transitionTimingFunction: {
			default: null,
			[centered]: motion.slowSpringEasing,
			[exiting]: 'ease-out',
		},
		opacity: { default: null, [hidden]: 0 },
		transform: {
			default: null,
			[hidden]: { default: 'scale(0.97)', [reduced]: 'none' },
		},
	},
	scrollRoot: {
		borderRadius: 'inherit',
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 'auto',
		maxHeight: 'inherit',
	},
	viewport: { height: 'auto', maxHeight: 'inherit' },
	body: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		boxSizing: 'border-box',
		minWidth: 0,
		padding: 24,
	},
	// FF's built-in ✕: a ghost icon button 12px in from the panel's top and
	// end corner, over the scrolling body (it stays put while the body scrolls).
	close: {
		position: 'absolute',
		top: 12,
		insetInlineEnd: 12,
		zIndex: 1,
	},
	title: {
		margin: 0,
		fontSize: size.title,
		lineHeight: size.titleLine,
		fontWeight: 'inherit',
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	description: {
		margin: 0,
		marginTop: -12,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
		textWrap: 'pretty',
	},
})
