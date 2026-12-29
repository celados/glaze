import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { colors, font, motion, size } from './tokens.stylex'

// Field on UI SDK (src/components/field.tsx,
// docs/ui-sdk-migration/components/field.md): the Fluid Functionalism field
// layout (registry/default/field.tsx) on UI SDK's parts: the label, the
// description and the errors, flush with the box's edge, and the field's
// orientation. The control's box is the control frame
// (./control-frame.stylex.ts). Every state is a selector on UI SDK's
// attributes (`data-invalid`, `data-disabled`), pseudo-classes and Glaze's own
// attributes on the field (`data-orientation`, `data-success`). The Ark-era
// frame the unrebuilt controls still draw is ./field.stylex.ts (on the legacy
// ledger).
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'

/**
 * The field root: its parts read its orientation and state, and the checkbox
 * and switch inside read its hover (`stylex.when.ancestor(':hover',
 * fieldMarker)`).
 */
export const fieldMarker = stylex.defineMarker()

// Orientation (`Field orientation`). A row is a grid: the control in its own
// column, and the label, description and errors stacked in the other (the
// text column FF's FieldContent gave). The control's column follows the order
// the app wrote: a control before its label sits at the start, after it at the
// end. `responsive` turns into the row once the surrounding FieldGroup is
// 28rem wide, whatever the viewport.
// A label around a whole field: a choice card (./choice-card.stylex.ts).
const wrapsField = ':has(> [data-slot="field"])'
// Invalid, except a choice card's title (the field's own label inside the
// card), which stays in the text color: the control and the error show it.
const invalidLabel =
	':is([data-invalid]):not([data-slot="field-label"] > [data-slot="field"] > *)'
const horizontal = ':is([data-orientation="horizontal"])'
const responsive = ':is([data-orientation="responsive"])'
const wide = '@container field-group (min-width: 28rem)'
// The field's row states, written out (the hover gate lint reads literals): the
// control at the start, before its label, or at the end, after it (the label,
// or its action row, is the first child); `responsive` only once wide.
const rowStart =
	':is([data-orientation="horizontal"]):not(:has(> [data-slot="field-label"]:first-child, > :first-child > [data-slot="field-label"]))'
const rowEnd =
	':is([data-orientation="horizontal"]):has(> [data-slot="field-label"]:first-child, > :first-child > [data-slot="field-label"])'
const wideStart =
	':is([data-orientation="responsive"]):not(:has(> [data-slot="field-label"]:first-child, > :first-child > [data-slot="field-label"]))'
const wideEnd =
	':is([data-orientation="responsive"]):has(> [data-slot="field-label"]:first-child, > :first-child > [data-slot="field-label"])'
// A row's alignment, beside one line or a message.
const rowOneLine =
	':is([data-orientation="horizontal"]):not(:has(> [data-slot="field-description"], > [data-slot="field-error"]))'
const rowMessage =
	':is([data-orientation="horizontal"]):has(> [data-slot="field-description"], > [data-slot="field-error"])'
const wideOneLine =
	':is([data-orientation="responsive"]):not(:has(> [data-slot="field-description"], > [data-slot="field-error"]))'
const wideMessage =
	':is([data-orientation="responsive"]):has(> [data-slot="field-description"], > [data-slot="field-error"])'
// The circle-alert glyph (lucide, ISC) as a mask, so the error's content stays
// UI SDK's: the app's text, or the browser's message.
const alertGlyph =
	'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Ccircle cx=%2712%27 cy=%2712%27 r=%2710%27/%3E%3Cline x1=%2712%27 x2=%2712%27 y1=%278%27 y2=%2712%27/%3E%3Cline x1=%2712%27 x2=%2712.01%27 y1=%2716%27 y2=%2716%27/%3E%3C/svg%3E")'

/** The UI SDK parts of a field (src/components/field.tsx). */
export const fieldPartStyles = stylex.create({
	// The container `orientation="responsive"` measures.
	group: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		containerType: 'inline-size',
		containerName: 'field-group',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	field: {
		boxSizing: 'border-box',
		display: {
			default: 'flex',
			[horizontal]: 'grid',
			[responsive]: { default: 'flex', [wide]: 'grid' },
		},
		flexDirection: 'column',
		gridTemplateColumns: {
			default: null,
			[rowStart]: 'auto minmax(0, 1fr)',
			[rowEnd]: 'minmax(0, 1fr) auto',
			[wideStart]: {
				default: null,
				[wide]: 'auto minmax(0, 1fr)',
			},
			[wideEnd]: {
				default: null,
				[wide]: 'minmax(0, 1fr) auto',
			},
		},
		// The control takes the first free cell of its column: the first row.
		gridAutoFlow: {
			default: null,
			[horizontal]: 'row dense',
			[responsive]: { default: null, [wide]: 'row dense' },
		},
		// Beside one line of text the control centers on it; beside a message
		// it aligns to the label's line.
		alignItems: {
			default: null,
			[rowOneLine]: 'center',
			[rowMessage]: 'start',
			[wideOneLine]: { default: null, [wide]: 'center' },
			[wideMessage]: { default: null, [wide]: 'start' },
		},
		columnGap: size.gap,
		rowGap: 4,
		width: '100%',
		minWidth: 0,
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	// `reserveMessage`: while no error shows, the field keeps an error's room
	// (the 4px gap and `--field-reserve-lines` caption lines, which Field sets
	// on itself) under its last part; an error shown takes it
	// (`errorReserved`), so nothing below moves.
	reserveMessage: {
		paddingBlockEnd: {
			default: `calc(var(--field-reserve-lines) * ${size.captionLine} + 4px)`,
			':has(> [data-slot="field-error"])': 0,
		},
	},
	label: {
		display: 'block',
		// Around a whole field (a choice card, whose frame is
		// `choiceCardStyles.card`) the label is the card: the full width,
		// pressable anywhere, fading its fill and border with its text.
		width: { default: 'fit-content', [wrapsField]: '100%' },
		gridColumnStart: {
			default: null,
			[stylex.when.ancestor(rowStart, fieldMarker)]: 2,
			[stylex.when.ancestor(rowEnd, fieldMarker)]: 1,
			[stylex.when.ancestor(wideStart, fieldMarker)]: {
				default: null,
				[wide]: 2,
			},
			[stylex.when.ancestor(wideEnd, fieldMarker)]: {
				default: null,
				[wide]: 1,
			},
		},
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		// Beside its control (a horizontal field) the label is the control's
		// own text: full contrast, FF's FieldTitle look.
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(horizontal, fieldMarker)]: colors.foreground,
			[invalidLabel]: danger.text,
		},
		cursor: {
			default: null,
			[stylex.when.ancestor(horizontal, fieldMarker)]: 'pointer',
			[wrapsField]: 'pointer',
		},
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		transitionProperty: {
			default: 'color',
			[wrapsField]: 'color, background-color, border-color',
		},
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	// The mark is decoration: its alternative text is empty, so the label's
	// accessible name stays the text alone.
	labelRequired: {
		'::after': {
			content: '"*" / ""',
			marginInlineStart: 2,
			color: danger.text,
		},
	},
	labelHidden: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clip: 'rect(0, 0, 0, 0)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
	// A label with an action (`FieldLabel action`): the label at the start, the
	// action at the end, on one baseline; the row is as tall as the label line.
	labelRow: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: size.gap,
		minWidth: 0,
		gridColumnStart: {
			default: null,
			[stylex.when.ancestor(rowStart, fieldMarker)]: 2,
			[stylex.when.ancestor(rowEnd, fieldMarker)]: 1,
			[stylex.when.ancestor(wideStart, fieldMarker)]: {
				default: null,
				[wide]: 2,
			},
			[stylex.when.ancestor(wideEnd, fieldMarker)]: {
				default: null,
				[wide]: 1,
			},
		},
	},
	labelAction: {
		flexShrink: 0,
		marginInlineStart: 'auto',
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	description: {
		display: 'block',
		margin: 0,
		gridColumnStart: {
			default: null,
			[stylex.when.ancestor(rowStart, fieldMarker)]: 2,
			[stylex.when.ancestor(rowEnd, fieldMarker)]: 1,
			[stylex.when.ancestor(wideStart, fieldMarker)]: {
				default: null,
				[wide]: 2,
			},
			[stylex.when.ancestor(wideEnd, fieldMarker)]: {
				default: null,
				[wide]: 1,
			},
		},
		textWrap: 'pretty',
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.normal,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	// Shown, the error opens from no height and fades in on the `moderate`
	// spring (`@starting-style`); reduced motion, and a reserved line, keep the
	// fade alone.
	error: {
		display: 'flex',
		alignItems: 'flex-start',
		gap: size.gap,
		gridColumnStart: {
			default: null,
			[stylex.when.ancestor(rowStart, fieldMarker)]: 2,
			[stylex.when.ancestor(rowEnd, fieldMarker)]: 1,
			[stylex.when.ancestor(wideStart, fieldMarker)]: {
				default: null,
				[wide]: 2,
			},
			[stylex.when.ancestor(wideEnd, fieldMarker)]: {
				default: null,
				[wide]: 1,
			},
		},
		overflow: 'hidden',
		interpolateSize: 'allow-keywords',
		color: danger.text,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.normal,
		opacity: { default: 1, '@starting-style': 0 },
		height: {
			default: 'auto',
			'@starting-style': {
				default: 0,
				'@media (prefers-reduced-motion: reduce)': 'auto',
			},
		},
		transitionProperty: 'opacity, height',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
		'::before': {
			content: '""',
			flexShrink: 0,
			display: 'block',
			marginBlockStart: 1,
			width: `calc(${size.icon} - 2px)`,
			height: `calc(${size.icon} - 2px)`,
			backgroundColor: 'currentColor',
			maskImage: alertGlyph,
			maskSize: '100% 100%',
			maskRepeat: 'no-repeat',
		},
	},
	// In a reserved room the error only fades: its room is already there. The
	// first error is at least the reserved lines tall, so a shorter one keeps
	// the room too: the field is as tall as the larger of the room and its
	// errors.
	errorReserved: {
		height: 'auto',
		minHeight: {
			default: null,
			':not([data-slot="field-error"] ~ *)': `calc(var(--field-reserve-lines) * ${size.captionLine})`,
		},
	},
})
