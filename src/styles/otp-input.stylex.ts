import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { colors, font, motion, shape, size } from './tokens.stylex'

// OTP Input on UI SDK's OTPInput
// (docs/ui-sdk-migration/dom-contract.md#otp-input). FF has no one-time-code
// field; this is Glaze's, in the control frame's vocabulary: each slot is a
// small field box (FF's 1px `border` border, neutral foreground/40 on the slot
// typing goes to, the danger color while the field is invalid), the character
// centered in tabular figures, and a blinking caret in an empty active slot.
//
// UI SDK lays its one native input over the root (transparent, absolutely
// positioned) and marks the slots `aria-hidden`; the slots read the input
// through the root marker: `:has(> [aria-invalid="true"])`. Every other state
// is UI SDK's: `data-active`, `data-fake-caret`, `data-filled`,
// `data-disabled`, `data-focused`, `data-complete`.

const forced = '@media (forced-colors: active)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const mix = (color: string, amount: string) =>
	`color-mix(in oklab, ${color} ${amount}, transparent)`
const invalid = ':has(> [aria-invalid="true"])'

/** The root: its slots read the input's invalid state through it. */
export const otpMarker = stylex.defineMarker()

const blink = stylex.keyframes({
	'0%, 50%': { opacity: 1 },
	'50.01%, 100%': { opacity: 0 },
})

export const otpInputStyles = stylex.create({
	/** UI SDK's root: the groups in a row, the input laid over them. */
	root: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: size.gap,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		cursor: { default: 'text', ':is([data-disabled])': 'default' },
	},
	/** A run of slots, 6px apart. */
	group: { display: 'flex', alignItems: 'center', gap: 6 },
	/** One character's box. */
	slot: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: size.control,
		height: size.control,
		borderRadius: shape.input,
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.title,
		lineHeight: size.titleLine,
		fontVariantNumeric: 'tabular-nums',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			[stylex.when.ancestor(invalid, otpMarker)]: danger.border,
			':is([data-active])': mix(colors.foreground, '40%'),
		},
		// oxlint-disable-next-line glaze-stylex/focus-outline -- a slot never takes focus (UI SDK's input does); the active slot draws the focus border (`borderColor` on `data-active`)
		outline: {
			default: 'none',
			[forced]: { default: null, ':is([data-active])': '2px solid Highlight' },
		},
		outlineOffset: { default: null, [forced]: -1 },
		transitionProperty: 'border-color',
		transitionDuration: motion.colorFade,
	},
	/** The caret an empty active slot draws (UI SDK hides the real one). */
	caret: {
		width: 1,
		height: size.bodyLine,
		backgroundColor: { default: colors.foreground, [forced]: 'CanvasText' },
		animationName: { default: blink, [reduced]: 'none' },
		// FF's caret blinks once a second: half the loop token.
		animationDuration: `calc(${motion.loopDuration} / 2)`,
		animationIterationCount: 'infinite',
		animationTimingFunction: 'step-end',
		pointerEvents: 'none',
	},
	/** Between groups: a short dash in the muted ink. */
	separator: {
		display: 'flex',
		color: colors.mutedForeground,
	},
	separatorIcon: { display: 'block', width: size.icon, height: size.icon },
})
