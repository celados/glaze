import * as stylex from '@stylexjs/stylex'

import { colors } from './tokens.stylex'

// Date Picker on UI SDK's DatePicker
// (docs/ui-sdk-migration/dom-contract.md#date-picker). FF's date picker: the
// field box of the control frame (the input, or a range's two inputs with a
// dash between, a clear button and the calendar trigger), and the calendar in
// the popover panel (src/styles/calendar.stylex.ts, the popup motion of
// src/styles/popup.stylex.ts). Every state is UI SDK's: `data-open`,
// `data-invalid`, `data-disabled`, `data-readonly` on the root and inputs,
// `data-empty` on Clear, `data-selected` on a preset.

const floating = ':is([data-presentation="popover"])'

export const datePickerStyles = stylex.create({
	/** UI SDK's root: the box; the popup sits in the top layer. */
	root: {
		display: 'inline-flex',
		flexDirection: 'column',
		minWidth: 0,
	},
	/** A range's dash between its two inputs. */
	dash: {
		flexShrink: 0,
		paddingInline: 4,
		color: colors.mutedForeground,
	},
	/** Clear shows only while there is a date to clear. */
	clear: {
		display: { default: null, ':is([data-empty])': 'none' },
	},
	/**
	 * The panel: two months side by side need more than the popover's 320px; the
	 * room UI SDK measured still bounds it, and the months wrap below it. On a
	 * screen shorter than the months its body scrolls in the popover's
	 * ScrollArea (FF scrolls the panel natively).
	 */
	content: {
		maxWidth: {
			default: null,
			[floating]: 'var(--available-width, 100vw)',
		},
	},
	/** The panel's body: the header, months and presets, 12px apart. */
	body: { gap: 12 },
	/** The presets under the months: a wrapping row of quiet buttons. */
	presets: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: 4,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	/** A preset whose value is the selection keeps the pressed fill. */
	presetSelected: {
		backgroundColor: { default: null, ':is([data-selected])': colors.active },
	},
})
