import * as stylex from '@stylexjs/stylex'

import { colors, shape, size } from './tokens.stylex'

// Number Input on UI SDK's NumberInput
// (docs/ui-sdk-migration/dom-contract.md#number-input). The box is the shared
// control frame (src/styles/control-frame.stylex.ts) rendered as UI SDK's
// `NumberInputGroup`; the step buttons wear the frame's action look. What is
// the number input's own: the root's column (a scrub handle such as the field
// label above the box), tabular figures in the input, and the scrub handle's
// cursor and the pointer-locked cursor UI SDK moves while it scrubs.
//
// Every state is a selector on UI SDK's attributes (`data-disabled`,
// `data-readonly`, `data-orientation`, `data-scrubbing`).
//
// The − and + are FF's NumberField steppers (registry/default/number-field.tsx,
// craft.md#number-field at 80c6f1f), copied from its Input type=number: side
// by side at the box's trailing end, 28px squares 4px from the edge (24px and
// 2px compact: the segmented item and its inset), their corners nested inside
// the box's. They share one fluid hover fill that glides from − to + (the
// group's `highlight`, attachFluidHover) and skips a button at its bound; their
// own fill is only the press.

const inactive = ':is([data-disabled], [data-readonly])'
const enabled = ':not(:disabled, [aria-disabled="true"])'
// Corners nested inside the box's, from the inset (FF nestedRadius).
const stepRadius = () => `max(0px, calc(${shape.input} - ${size.segmentPad}))`

export const numberInputStyles = stylex.create({
	/** UI SDK's root: the scrub handle (a label) above the box. */
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		minWidth: 0,
	},
	/** The box: the steppers' fluid hover fill is placed in here. */
	group: { position: 'relative' },
	/** A stepper, over the frame's action: a square with nested corners. */
	step: {
		width: size.segmentItem,
		minWidth: size.segmentItem,
		height: size.segmentItem,
		paddingInline: 0,
		borderRadius: stepRadius(),
		// The shared fill is the hover; the button keeps only its press.
		backgroundColor: {
			default: 'transparent',
			[`${enabled}:active`]: colors.active,
		},
	},
	/** The − sits against the +, with no gap between them. */
	stepFirst: { marginInlineEnd: `calc(-1 * ${size.gap})` },
	/** The + sits the inset from the box's outer edge (inside its 1px border). */
	stepLast: {
		marginInlineEnd: `calc(${size.segmentPad} - ${size.px} - 1px)`,
	},
	/** Under the underline variant the box has no inline padding or border. */
	stepLastFlush: { marginInlineEnd: 0 },
	/** The steppers' shared hover fill, in their corners. */
	highlight: { borderRadius: stepRadius() },
	/** The input: figures keep one width while the value steps. */
	control: { fontVariantNumeric: 'tabular-nums' },
	/** The scrub handle: a resize cursor; it holds the app's handle text. */
	scrubArea: {
		alignSelf: 'flex-start',
		cursor: {
			default: 'ew-resize',
			':is([data-orientation="vertical"])': 'ns-resize',
			[inactive]: 'default',
		},
		touchAction: 'none',
		userSelect: 'none',
		WebkitUserSelect: 'none',
	},
	/**
	 * The cursor UI SDK draws in the body while the pointer is locked: the glyph
	 * centered on the pointer (negative margins, as UI SDK's docs say).
	 */
	scrubCursor: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		marginTop: `calc(${size.icon} / -2)`,
		marginLeft: `calc(${size.icon} / -2)`,
		color: colors.foreground,
		pointerEvents: 'none',
	},
	/** The cursor's arrows, across for a horizontal scrub. */
	scrubCursorIcon: {
		display: 'block',
		width: '100%',
		height: '100%',
		rotate: '90deg',
	},
	scrubCursorIconVertical: { rotate: '0deg' },
})
