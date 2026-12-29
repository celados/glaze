import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { choiceCardStyles as choiceCard } from '../styles/choice-card.stylex'
import { fieldMarker, fieldPartStyles as s } from '../styles/field-parts.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/field`: the Fluid Functionalism field layout, one
// function per part, on UI SDK's Field (`@celados/glaze/primitives/field`).
// The control's box is `@celados/glaze/stylex/control-frame`; the raw styles
// are src/styles/field-parts.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <FieldGroup {...group()}>                 the container a responsive field
//                                             measures (`field-group`)
//     <Field {...field()} data-orientation="vertical">
//       <FieldLabel {...label()} />           or, with an action beside it:
//       <div {...labelRow()}><FieldLabel {...label()} /><a {...labelAction()} /></div>
//       <ControlFrame>…</ControlFrame>        the control (stylex/control-frame)
//       <FieldDescription {...description()} />
//       <FieldError {...error()} />
//     </Field>
//   </FieldGroup>
//
// - The field carries `data-orientation` (`vertical`, `horizontal`,
//   `responsive`) and, while it shows its success tick, `data-success`; both
//   are the app's (Glaze's `Field` sets them). UI SDK's `data-invalid` and
//   `data-disabled` are on every part.
// - The parts are the field's direct children, found by UI SDK's `data-slot`
//   (`field-label`, `field-description`, `field-error`): a horizontal field's
//   columns follow whether the label (or the label row) comes first.
// - `field` carries the field marker: a control frame's tick and trailing
//   glyph, a checkbox or a switch inside read the field's state and hover
//   through it.
// - A `FieldLabel` around a whole `Field` is a choice card (the label's list
//   includes the card look; it applies through `:has(> [data-slot="field"])`).
// - `reserveMessage`: the field keeps that many caption lines under it while
//   no error shows (`--field-reserve-lines`, set inline by `field`), and the
//   first error takes the room (`error` with the same option).

export type FieldStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * Control frame variant: `'bordered'` (the default), `'borderless'`, or
	 * `'underline'` (bottom rule only, for editorial forms). Pass the same option
	 * to `controlFrameStyle()` or `input()` when composing from the layers.
	 */
	variant?: ControlVariant
	/**
	 * Caption lines kept for an error while none shows: `true` one, a number that
	 * many. Pass the same value to `field` and `error`.
	 */
	reserveMessage?: boolean | number
	/** The label marks a required control with an asterisk (not in its name). */
	required?: boolean
	/** The label stays for assistive technology without being drawn. */
	labelHidden?: boolean
}

type FieldPart =
	| 'group'
	| 'field'
	| 'label'
	| 'labelRow'
	| 'labelAction'
	| 'description'
	| 'error'

/** The caption lines a `reserveMessage` value keeps (0: none). */
export const reservedLines = (value: boolean | number | undefined) =>
	value === true
		? 1
		: typeof value === 'number' && value > 0
			? Math.ceil(value)
			: 0

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function fieldStyleList(
	options: FieldStyleOptions = {},
): Record<FieldPart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	const reserved = reservedLines(options.reserveMessage) > 0
	return {
		group: ordered(size, s.group),
		field: ordered(
			fieldMarker,
			size,
			s.field,
			reserved ? s.reserveMessage : null,
		),
		label: ordered(
			s.label,
			choiceCard.card,
			options.required ? s.labelRequired : null,
			options.labelHidden ? s.labelHidden : null,
		),
		labelRow: ordered(s.labelRow),
		labelAction: ordered(
			...buttonStyleList({ variant: 'link' }).root,
			s.labelAction,
		),
		description: ordered(s.description),
		error: ordered(s.error, reserved ? s.errorReserved : null),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type FieldPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism field layout as part functions, one per element of
 * the structure above. Options apply to every part; each part takes extra
 * StyleX styles (or a `stylex.createTheme` theme), which compose after its own
 * and win conflicts:
 *
 * `const look = fieldStyle(); <Field {...look.field()}
 * data-orientation="vertical"><FieldLabel {...look.label()}>Email</FieldLabel>
 * …<FieldError {...look.error()} /></Field>`
 */
export function fieldStyle(
	options?: FieldStyleOptions,
): Record<FieldPart, FieldPartStyle> {
	const list = fieldStyleList(options)
	const lines = reservedLines(options?.reserveMessage)
	const parts = {} as Record<FieldPart, FieldPartStyle>
	for (const part of Object.keys(list) as FieldPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	// The reserved caption lines, read by the field's padding and its first
	// error.
	const field = parts.field
	parts.field = (...styles) => {
		const props = field(...styles)
		return lines > 0
			? {
					...props,
					style: {
						...props.style,
						'--field-reserve-lines': String(lines),
					} as StyleProps['style'],
				}
			: props
	}
	return parts
}
