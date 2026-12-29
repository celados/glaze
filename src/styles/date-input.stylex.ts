import * as stylex from '@stylexjs/stylex'

import { colors, font, motion, shape, size } from './tokens.stylex'

// Date Input and Time Input on UI SDK's segmented inputs
// (docs/ui-sdk-migration/dom-contract.md#date-input, #time-input). The box is
// the shared control frame in its group mode
// (src/styles/control-frame.stylex.ts): UI SDK's root is the box and reads
// its own `data-invalid` / `data-disabled` and the focus inside it. What is
// the segmented input's own: the segments sit flush (the frame's 8px gap
// would read as separate fields), each a bare input in tabular figures that
// fills while it has focus, the text between them and an empty segment's
// placeholder muted, and a Field's success tick pushed to the box's end.
//
// Every state is a selector on UI SDK's attributes: `data-type` (`literal`
// for the text between segments), `data-empty`, `data-disabled`,
// `data-readonly`.

const literal = ':is([data-type="literal"])'

export const dateInputStyles = stylex.create({
	/** UI SDK's root, after the frame's box: flush segments. */
	root: {
		gap: 0,
		cursor: { default: 'text', ':is([data-disabled])': 'default' },
	},
	/** A segment: an input as wide as its text, or the text between. */
	segment: {
		boxSizing: 'content-box',
		margin: 0,
		paddingBlock: 0,
		paddingInline: { default: 2, [literal]: 1 },
		borderWidth: 0,
		borderRadius: shape.chipRemove,
		backgroundColor: {
			default: 'transparent',
			':focus': colors.accent,
		},
		color: {
			default: colors.foreground,
			[literal]: colors.mutedForeground,
			':is([data-empty])': colors.mutedForeground,
			':focus': colors.foreground,
		},
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		lineHeight: size.bodyLine,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'center',
		caretColor: 'transparent',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the frame around the segments draws the focus ring (its group mode, `:has(:focus-visible)`); the segment fills
		outline: 'none',
		fieldSizing: 'content',
		cursor: { default: 'text', ':disabled': 'default' },
		'::placeholder': { color: colors.mutedForeground },
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
	},
	/** The success tick at the box's end, after the segments. */
	tick: { marginInlineStart: 'auto' },
})
