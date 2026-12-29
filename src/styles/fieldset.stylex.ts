import * as stylex from '@stylexjs/stylex'

import { colors, font, size } from './tokens.stylex'

// Field Set on UI SDK's FieldSet and FieldLegend
// (docs/ui-sdk-migration/dom-contract.md#fieldset). FF has no fieldset; its
// fields are frameless (registry/default/input-group.tsx), so the set is
// frameless too: the native `<fieldset>` without its border, padding and
// margin, and a legend flush with the field labels: a subtitle in the text
// color and semibold, or `variant="label"`, the field label's own look (a set
// nested in a group). The native legend sits in the set's (zero) top border,
// so it lays out as the set's first line, its margin under it. While the set is disabled (UI SDK's
// `data-disabled`) the legend dims once; every control inside dims itself.

export const fieldsetStyles = stylex.create({
	/**
	 * UI SDK's native `<fieldset>`, frameless; what follows the legend (a
	 * description, the fields) 12px apart, FieldGroup's rhythm.
	 */
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		minWidth: 0,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		fontFamily: font.sans,
		color: colors.foreground,
	},
	/** UI SDK's native `<legend>`: the set's first line. */
	legend: {
		display: 'block',
		boxSizing: 'border-box',
		width: '100%',
		padding: 0,
		marginBlockEnd: 4,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		fontVariationSettings: font.semibold,
		color: colors.foreground,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	/** The field label's look, for a set inside a group. */
	legendLabel: {
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		color: colors.mutedForeground,
	},
})
