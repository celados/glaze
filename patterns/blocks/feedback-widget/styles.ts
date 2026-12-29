import {
	brand,
	colors,
	fixed,
	motion,
	shadows,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import { danger, success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

import { feedbackTriggerMarker } from './markers.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const starting = ':is([data-starting-style])'
const ending = ':is([data-ending-style])'
const open = ':is([data-open])'
const ease = 'cubic-bezier(0.22, 1, 0.36, 1)'
// The panel and the button trade places: transform over 0.4s, opacity and
// blur over 0.22s; instant under reduced motion.
const swap = () =>
	({
		transitionProperty: 'transform, opacity, filter',
		transitionDuration: { default: '0.4s, 0.22s, 0.22s', [reduced]: '0s' },
		transitionTimingFunction: ease,
	}) as const

export const feedbackStyles = stylex.create({
	root: {
		pointerEvents: 'none',
		position: 'absolute',
		bottom: 16,
		zIndex: 30,
		right: 16,
	},
	left: { right: 'auto', left: 16 },
	shell: {
		pointerEvents: 'auto',
		position: 'absolute',
		bottom: 0,
		right: 0,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
		color: colors.foreground,
		boxShadow: shadows.shadow5,
		transformOrigin: 'bottom right',
		width: 48,
		height: 48,
		borderRadius: 40,
	},
	shellLeft: { left: 0, right: 'auto', transformOrigin: 'bottom left' },
	// UI SDK's inline popover, inside the shell's border: it slides in from the
	// button's side as it fades and sharpens.
	content: {
		boxSizing: 'border-box',
		position: 'absolute',
		top: 0,
		right: 0,
		left: 'auto',
		bottom: 'auto',
		margin: 0,
		width: 'calc(min(86vw, 320px) - 2px)',
		padding: 8,
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: 'inherit',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- popover content, tabIndex=-1 programmatic focus only
		outline: 'none',
		opacity: { default: 1, [starting]: 0, [ending]: 0 },
		filter: {
			default: 'none',
			[starting]: 'blur(2px)',
			[ending]: 'blur(2px)',
			[reduced]: 'none',
		},
		transform: {
			default: 'none',
			[starting]: 'translateX(40px) scale(0.97)',
			[ending]: 'translateX(40px) scale(0.97)',
			[reduced]: 'none',
		},
		...swap(),
	},
	contentLeft: {
		right: 'auto',
		left: 0,
		transform: {
			default: 'none',
			[starting]: 'translateX(-40px) scale(0.97)',
			[ending]: 'translateX(-40px) scale(0.97)',
			[reduced]: 'none',
		},
	},
	view: { position: 'relative' },
	trigger: {
		position: 'absolute',
		bottom: 0,
		right: 0,
		width: 48,
		height: 48,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 0,
		padding: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		cursor: 'pointer',
		// Out of the way while the panel is open: faded, then hidden (and out of
		// reach of the pointer and the tab order).
		opacity: { default: 1, [open]: 0 },
		visibility: { default: 'visible', [open]: 'hidden' },
		filter: { default: 'none', [open]: 'blur(2px)', [reduced]: 'none' },
		transform: {
			default: 'none',
			[open]: 'translateX(-40px)',
			[reduced]: 'none',
		},
		// The button hides once faded and shows at once on close, so focus can
		// come back to it.
		transitionProperty: 'transform, opacity, filter, visibility',
		transitionDuration: {
			default: '0.4s, 0.22s, 0.22s, 0s',
			[open]: '0.4s, 0.22s, 0.22s, 0.22s',
			[reduced]: '0s',
		},
		transitionTimingFunction: ease,
	},
	triggerLeft: {
		left: 0,
		right: 'auto',
		transform: {
			default: 'none',
			[open]: 'translateX(40px)',
			[reduced]: 'none',
		},
	},
	triggerGlyph: {
		display: 'flex',
		transform: {
			default: 'none',
			[stylex.when.ancestor(open, feedbackTriggerMarker)]:
				'rotate(45deg) scale(0.97)',
			[reduced]: 'none',
		},
		transitionProperty: 'transform',
		transitionDuration: { default: '0.4s', [reduced]: '0s' },
		transitionTimingFunction: ease,
	},
	glyph: { width: 20, height: 20 },
	formCard: {
		minHeight: 150,
		borderRadius: shape.panel,
		backgroundColor: `color-mix(in oklch, ${colors.border} 60%, transparent)`,
		paddingInline: 16,
		paddingBlock: 14,
		// The textarea inside draws no outline; the card shows its focus.
		boxShadow: {
			default: null,
			':has(textarea:focus-visible)': `0 0 0 1px ${brand.focusRing}`,
		},
	},
	header: {
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 12,
	},
	title: {
		margin: 0,
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontWeight: 600,
		color: colors.foreground,
	},
	close: {
		display: 'flex',
		width: 20,
		height: 20,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 9999,
		borderWidth: 0,
		padding: 0,
		backgroundColor: `color-mix(in oklch, ${colors.foreground} 7%, transparent)`,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	closeGlyph: { width: 12, height: 12 },
	textarea: {
		display: 'inline-block',
		marginTop: 8,
		width: '100%',
		resize: 'none',
		backgroundColor: 'transparent',
		borderWidth: 0,
		padding: 0,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- formCard draws the ring via :has(textarea:focus-visible)
		outline: 'none',
		fontFamily: 'inherit',
		fontSize: {
			default: size.title,
			'@media (min-width: 768px)': size.subtitle,
		},
		lineHeight: { default: '24px', '@media (min-width: 768px)': '20px' },
		color: colors.foreground,
		'::placeholder': {
			color: `color-mix(in oklch, ${colors.mutedForeground} 60%, transparent)`,
		},
	},
	buttons: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingInline: 4,
		paddingTop: 8,
		paddingBottom: 4,
	},
	cancel: {
		flex: 1,
		backgroundColor: colors.border,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
	},
	submit: {
		flex: 1,
		backgroundColor: {
			default: colors.foreground,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklch, ${colors.foreground} 90%, transparent)`,
			},
		},
		color: colors.background,
	},
	error: {
		borderRadius: shape.panel,
		backgroundColor: `color-mix(in oklch, ${colors.border} 60%, transparent)`,
		paddingInline: 16,
		paddingBlock: 20,
		textAlign: 'center',
	},
	errorIcon: {
		marginInline: 'auto',
		display: 'flex',
		width: 48,
		height: 48,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 9999,
		backgroundColor: danger.soft,
		color: danger.text,
	},
	errorTitle: { marginTop: 12 },
	body: {
		margin: 0,
		fontSize: size.caption,
		lineHeight: '19.5px',
		color: colors.mutedForeground,
	},
	errorBody: { marginTop: 4 },
	retry: { marginTop: 16 },
	sent: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		borderRadius: shape.panel,
		backgroundColor: `color-mix(in oklch, ${colors.border} 60%, transparent)`,
		paddingInline: 16,
		paddingBlock: 24,
		textAlign: 'center',
	},
	successWrap: {
		position: 'relative',
		marginBottom: 4,
		display: 'flex',
		width: 48,
		height: 48,
		alignItems: 'center',
		justifyContent: 'center',
	},
	successCircle: {
		display: 'flex',
		width: 48,
		height: 48,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 9999,
		backgroundColor: success.primary,
		color: fixed.white,
	},
	sprinkle: {
		position: 'absolute',
		width: 6,
		height: 6,
		borderRadius: 9999,
		opacity: 0,
		backgroundColor: success.primary,
	},
	accentSprinkle: { backgroundColor: brand.accent },
})
