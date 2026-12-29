import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { colors, font, motion, size } from './tokens.stylex'

// The Fluid combobox on UI SDK's Combobox and Autocomplete
// (docs/ui-sdk-migration/components/combobox.md). The field box is the control
// frame (control-frame.stylex.ts) and the list the Select's popup and rows
// (select.stylex.ts); these are what a searchable list adds: the chips box of a
// multiple selection, the chips, the chevron that turns while the list is
// open, the empty message, the create row and the marked text of a match.
// States are UI SDK's attributes: `data-open` on the trigger, `data-empty` /
// `data-loading` on the empty part, `data-pending` / `data-highlighted` on
// the create row.

const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// One action button and the gap before it (control-frame `action`).
const actionRoom = () => `(${size.fieldInner} + ${size.gap})`

export const comboboxStyles = stylex.create({
	// The box and its error text: it fills its container, never narrower than
	// a field.
	field: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		width: '100%',
		minWidth: size.fieldMinWidth,
	},
	// A multiple selection: the frame wraps its chips and grows a line at a
	// time, the input taking what is left of the last line.
	chipsBox: {
		flexWrap: 'wrap',
		height: 'auto',
		minHeight: size.control,
		paddingBlock: 3,
		rowGap: 4,
		columnGap: 4,
	},
	// FF's combobox field insets its content 10px (8px compact), a notch
	// tighter than an input field. After the frame's `box`.
	inset: { paddingInline: size.fieldPx },
	// The chips box's actions, out of the flow at the end of its first line:
	// chips and the input wrap under them, never the chevron.
	chipsActions: {
		position: 'absolute',
		insetBlockStart: 0,
		insetInlineEnd: size.fieldPx,
		display: 'flex',
		alignItems: 'center',
		gap: size.gap,
		// The first line inside the frame's 1px border.
		height: `calc(${size.control} - 2px)`,
	},
	chipsActionsUnderline: { insetInlineEnd: 0 },
	// The room the actions take at the end of every line (the chevron, and the
	// clear button when there is one).
	chipsReserveOne: {
		position: 'relative',
		paddingInlineEnd: `calc(${size.fieldPx} + ${actionRoom()})`,
	},
	chipsReserveTwo: {
		position: 'relative',
		paddingInlineEnd: `calc(${size.fieldPx} + 2 * ${actionRoom()})`,
	},
	chipsReserveOneUnderline: {
		position: 'relative',
		paddingInlineEnd: `calc(${actionRoom()})`,
	},
	chipsReserveTwoUnderline: {
		position: 'relative',
		paddingInlineEnd: `calc(2 * ${actionRoom()})`,
	},
	inputInChips: {
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 64,
		width: 'auto',
		minWidth: 64,
		height: `calc(${size.control} - 8px)`,
	},
	// The chevron in the trigger turns over while the list is open.
	chevron: {
		transform: { default: null, ':is([data-open] > *)': 'rotate(180deg)' },
		transitionProperty: 'transform',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: tailwindEase,
	},
	chipText: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	chipRemoveIcon: { display: 'block', width: 12, height: 12 },
	// Read-only and disabled chips keep their text and lose the remove button.
	chipRemoveLocked: {
		display: { default: null, ':is([data-disabled])': 'none' },
	},
	errorText: {
		fontSize: 12,
		lineHeight: '16px',
		color: danger.text,
		paddingInlineStart: 12,
	},
	errorTextUnderline: { paddingInlineStart: 0 },
	list: { display: 'flex', flexDirection: 'column', gap: 2 },
	// Shown while nothing matches (or results load): one muted line where the
	// rows would be, so the popup keeps a body.
	empty: {
		display: {
			default: 'none',
			':is([data-empty], [data-loading])': 'block',
		},
		paddingInline: size.itemPx,
		paddingBlock: 8,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'center',
	},
	// The marked part of a matching row's text: the semibold token (FF
	// autocomplete-core AutocompleteMatch), whose optical size holds the
	// width, in the foreground ink.
	mark: {
		backgroundColor: 'transparent',
		color: { default: colors.foreground, [forced]: 'inherit' },
		fontVariationSettings: font.semibold,
		textDecorationLine: { default: null, [forced]: 'underline' },
	},
	// The create row: the plus glyph, then "Create …"; it dims while its
	// action runs.
	create: {
		opacity: { default: 1, ':is([data-pending])': 0.6 },
		cursor: { default: 'pointer', ':is([data-pending])': 'progress' },
	},
	createGlyph: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
	},
})
