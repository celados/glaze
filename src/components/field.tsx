import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/field'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg, StyleProps } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'
import type { FieldStyleOptions } from '../stylex/field'

import {
	ControlFrame,
	FieldFrameContext,
	FrameAction,
	FrameTick,
	useFieldFrame,
	type FieldFrame,
	type FrameActionProps,
} from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { controlFrameStyle } from '../stylex/control-frame'
import { fieldStyle, reservedLines } from '../stylex/field'

// Field on UI SDK (docs/ui-sdk-migration/components/field.md): UI SDK's parts
// and model verbatim (`node_modules/@ui-sdk/solid/docs/components/field.md`).
// The field wires the label, description and errors to the control inside it
// (one of UI SDK's controls, Glaze's Switch or Select, `FieldControl`, or an
// app's own control in the public `ControlFrame`), and validates natively.
// Glaze adds the Fluid Functionalism design as data props (orientation,
// reserved message lines, the success tick, glyphs, a suffix and actions);
// every state is a selector on UI SDK's attributes and Glaze's own
// (`data-orientation`, `data-success`). Built from public layers only:
// `primitives/field`, `primitives/control-frame`, `stylex/field` and
// `stylex/control-frame`.

/**
 * An action described by data: a button Glaze draws (the label as its text, or
 * as its name beside an icon) on UI SDK's Button. `render` swaps the element,
 * as on every part: `render={(props) => <a href="/forgot" {...props} />}` for a
 * link; its props already carry the children. Disabled (its own `disabled`, or
 * its control's or field's), UI SDK takes it out of the tab order and ignores
 * its presses (a link does not navigate).
 */
export type FieldAction = {
	/** The action's text, or its accessible name when it shows an icon only. */
	label: string
	/** A glyph; inside the box the action shows it alone. */
	icon?: IconComponent
	onClick?: (event: MouseEvent) => void
	/** A toggle's state (`aria-pressed`), e.g. a reveal button. */
	pressed?: boolean
	disabled?: boolean
	render?: FrameActionProps['render']
}

/**
 * What a control draws inside its frame, as data: the decoration contract every
 * control rebuilt into a Field shares. Each key is optional; a control with
 * none of them, in a field without `success`, draws no frame of its own.
 */
export type ControlDecoration = {
	/**
	 * A leading glyph inside the box. It wakes with the control: muted at rest,
	 * the text color and a heavier stroke on hover and focus.
	 */
	icon?: IconComponent
	/** A trailing glyph, the same wake as `icon`; the success tick replaces it. */
	trailingIcon?: IconComponent
	/** Text after the value inside the box, muted (a domain after a slug). */
	suffix?: string
	/**
	 * An action inside the box at its trailing edge (a reveal toggle, a clear): a
	 * quiet glyph button with the `label` as its name, or the label as text
	 * without an icon. Focusing it does not ring the box. It is disabled while
	 * the control is disabled or read-only.
	 */
	action?: FieldAction
}

/** Whether a decoration has anything to draw. */
const decorates = (decoration: ControlDecoration) =>
	decoration.icon !== undefined ||
	decoration.trailingIcon !== undefined ||
	decoration.suffix !== undefined ||
	decoration.action !== undefined

/**
 * A `FieldAction` on UI SDK's button (`FrameAction`): the icon alone with the
 * label as its name (`iconOnly`, inside the box), or the label as its text.
 */
function Action(props: {
	action: FieldAction
	iconOnly: boolean
	look: StyleProps
	iconLook: StyleProps
	disabled?: boolean
}) {
	const Glyph = dynamic(() => props.action.icon)
	const named = () => props.iconOnly && props.action.icon !== undefined
	return (
		<FrameAction
			{...props.look}
			aria-label={named() ? props.action.label : undefined}
			aria-pressed={
				props.action.pressed === undefined
					? undefined
					: props.action.pressed
						? 'true'
						: 'false'
			}
			disabled={!!props.disabled || !!props.action.disabled}
			onClick={(event) => props.action.onClick?.(event)}
			render={props.action.render}
		>
			<Show when={props.action.icon}>
				<Glyph aria-hidden="true" {...props.iconLook} />
			</Show>
			<Show when={!named()}>{props.action.label}</Show>
		</FrameAction>
	)
}

type Styled = {
	/**
	 * StyleX overrides for the part, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

type FieldOwn = Styled & {
	/** Pins the field to one density step; omitted, it follows the size theme. */
	size?: FieldStyleOptions['size']
	/**
	 * `'vertical'` (the default) stacks the parts, 4px apart. `'horizontal'` puts
	 * the control beside its text: the label, description and errors stack in one
	 * column, the label in the control's own text color (a switch or checkbox
	 * row). The control sits at the start when it comes before the label, at the
	 * end when it comes after. `'responsive'` is vertical until the surrounding
	 * `FieldGroup` is 28rem wide, then horizontal.
	 */
	orientation?: 'vertical' | 'horizontal' | 'responsive'
	/**
	 * Keeps room for an error under the field while none shows, so an error
	 * appearing (it only fades in) moves nothing below the field: `true` keeps
	 * one caption line, a number that many lines (`2` for an error that may
	 * wrap). The first error takes the room; an error, or several, taller than
	 * the reserved lines grows the field by the difference.
	 */
	reserveMessage?: boolean | number
	/**
	 * How the control's frame is drawn: `'bordered'` (the default, FF's 1px
	 * rounded box), `'borderless'` (no border at rest; hairline on hover and
	 * focus), or `'underline'` (1px bottom rule only that darkens on focus /
	 * `:focus-within`). Inherited by every ControlFrame control inside the field
	 * (`FieldControl`, `SelectTrigger`, `NumberInput`, `ComboboxInput`,
	 * `AutocompleteInput`, `PasswordInput`, `DatePicker`, `DateInput`,
	 * `TimeInput`); an explicit `variant` on the control wins.
	 */
	variant?: ControlVariant
	/**
	 * Draws a tick in the control's box while the field does not show as invalid:
	 * at the trailing edge of a `FieldControl` (it replaces `trailingIcon`),
	 * beside the chevron of a Select. Decoration only: the app says why in words
	 * where it matters. `false` is the same as leaving it out.
	 */
	success?: boolean
}

/**
 * UI SDK's `Field` props verbatim: `name`, `disabled`, `invalid` (`true` shows
 * the errors now, `false` none, omitted the browser's validation after a
 * submit), `debug`, `render`, `children`, and the `<div>`'s own attributes. The
 * children are the field's: a `FieldLabel`, the control, a `FieldDescription`
 * and `FieldError`s, in the order the app wants.
 */
export type FieldProps = Omit<
	ComponentProps<typeof Sdk.Field>,
	keyof FieldOwn
> &
	FieldOwn

/**
 * A form control with its label, description and errors: a column, or a row
 * (`orientation`). UI SDK ties them together (`for`, `aria-labelledby`,
 * `aria-describedby`, `aria-invalid`) and shows the errors once a submit finds
 * the control invalid, or while `invalid` is set.
 */
export function Field(props: FieldProps) {
	const rest = omit(
		props,
		'size',
		'variant',
		'styles',
		'class',
		'style',
		'orientation',
		'reserveMessage',
		'success',
	)
	const design: FieldFrame = {
		success: () => props.success === true,
		reserveMessage: () => reservedLines(props.reserveMessage),
		variant: () => props.variant ?? 'bordered',
	}
	const look = () =>
		fieldStyle({
			size: props.size,
			variant: props.variant,
			reserveMessage: design.reserveMessage(),
		})
	return (
		<FieldFrameContext value={design}>
			<Sdk.Field
				{...rest}
				data-orientation={props.orientation ?? 'vertical'}
				data-success={props.success ? '' : undefined}
				{...withStyleX(() => look().field(props.styles), props)}
			/>
		</FieldFrameContext>
	)
}

type FieldLabelOwn = Styled & {
	/**
	 * An action on the label's row (a "Forgot password?" link): the label at the
	 * start, the action at the end, on one baseline. It renders beside the
	 * `<label>`, never inside it, so it is not part of the control's name, and it
	 * precedes the control in the tab order. It is disabled while the field is.
	 */
	action?: FieldAction
	/**
	 * Keeps the label for assistive technology without drawing it (a field whose
	 * placeholder carries the meaning); an `action` still shows at the row's
	 * end.
	 */
	visuallyHidden?: boolean
}

/**
 * UI SDK's `FieldLabel` props verbatim (`render`, `children`, the `<label>`'s
 * attributes). Its text is the control's accessible name.
 */
export type FieldLabelProps = Omit<
	ComponentProps<typeof Sdk.FieldLabel>,
	keyof FieldLabelOwn
> &
	FieldLabelOwn

/**
 * The control's name, muted above a text control and in the text color beside
 * it (a horizontal field); danger while the field shows as invalid, and marked
 * with an asterisk (not part of the name) when the control is required. Around
 * a whole `Field` it is a choice card: a bordered card that fills on hover and
 * rings while the choice control inside has keyboard focus. Inside the card the
 * field's own `FieldLabel` is the title (render it as a `<span>`: a label holds
 * no label); it stays in the text color while the field is invalid.
 */
export function FieldLabel(props: FieldLabelProps) {
	const field = Sdk.useFieldControl()
	const rest = omit(
		props,
		'styles',
		'class',
		'style',
		'action',
		'visuallyHidden',
	)
	const look = () => fieldStyle()
	const label = () => (
		<Sdk.FieldLabel
			{...rest}
			{...withStyleX(
				(state: Sdk.FieldState) =>
					fieldStyle({
						required: state?.required,
						labelHidden: props.visuallyHidden,
					}).label(props.styles),
				props,
			)}
		/>
	)
	return (
		<Show when={props.action} fallback={label()}>
			{(action) => (
				<div {...look().labelRow()}>
					{label()}
					<Action
						action={action()}
						iconOnly={false}
						look={look().labelAction()}
						iconLook={controlFrameStyle().actionIcon()}
						disabled={field?.disabled()}
					/>
				</div>
			)}
		</Show>
	)
}

type FieldControlOwn = Styled &
	ControlDecoration & {
		/**
		 * How the control's frame is drawn: `'bordered'` (default), `'borderless'`,
		 * or `'underline'` (bottom rule only); omitted, inherits the enclosing
		 * `Field`'s `variant`.
		 */
		variant?: ControlVariant
	}

/**
 * UI SDK's `FieldControl` props verbatim: an `<input>` with every input
 * attribute and handler (`type`, `name`, `value`, `required`, `pattern`, …), or
 * another native control through `render` (a `<textarea>` grows from three
 * lines to ten, a `<select>` keeps the box). Glaze adds the decorations of a
 * single-line control: `icon`, `trailingIcon`, `suffix`, `action`.
 */
export type FieldControlProps = Omit<
	ComponentProps<typeof Sdk.FieldControl>,
	keyof FieldControlOwn
> &
	FieldControlOwn

/**
 * The field's native control in the Fluid Functionalism box: a 1px border
 * that fills on hover, darkens to a neutral border on focus and turns danger
 * while invalid. Decorated (an icon, a suffix, an action, or a field with
 * `success`), the box is the control frame around the glyphs and the control;
 * the control stays the host of every attribute, and the same element across
 * both.
 */
export function FieldControl(props: FieldControlProps) {
	const field = Sdk.useFieldControl()
	const design = useFieldFrame()
	const rest = omit(
		props,
		'icon',
		'trailingIcon',
		'suffix',
		'action',
		'variant',
		'styles',
		'class',
		'style',
	)
	const drawn = () => decorates(props) || !!design?.success()
	// An action acts on the value: none while the control cannot change it.
	const locked = () =>
		!!props.disabled ||
		(props.readonly !== undefined && props.readonly !== false) ||
		!!field?.disabled()
	const variant = () => props.variant ?? design?.variant?.()
	const look = () => controlFrameStyle({ drawn: drawn(), variant: variant() })
	const Glyph = dynamic(() => props.icon)
	const TrailingGlyph = dynamic(() => props.trailingIcon)
	return (
		<ControlFrame {...look().frame()} locked={locked()}>
			<Show when={props.icon}>
				<Glyph aria-hidden="true" {...look().icon()} />
			</Show>
			<Sdk.FieldControl
				{...rest}
				data-frame-control={drawn() ? '' : undefined}
				{...withStyleX(() => look().control(props.styles), props)}
			/>
			<Show when={props.suffix}>
				<span {...look().suffix()}>{props.suffix}</span>
			</Show>
			<Show when={props.trailingIcon}>
				<TrailingGlyph aria-hidden="true" {...look().trailingIcon()} />
			</Show>
			<FrameTick {...look().tick()} path={look().tickPath()} />
			<Show when={props.action}>
				{(action) => (
					<Action
						action={action()}
						iconOnly
						look={look().action()}
						iconLook={look().actionIcon()}
					/>
				)}
			</Show>
		</ControlFrame>
	)
}

/**
 * UI SDK's `FieldDescription` props verbatim (`render`, `children` as a value
 * or a function of the field's state, the `<p>`'s attributes).
 */
export type FieldDescriptionProps = Omit<
	ComponentProps<typeof Sdk.FieldDescription>,
	keyof Styled
> &
	Styled

/**
 * Helper text under the control, linked to it by `aria-describedby`. It stays
 * while an error shows: both describe the control.
 */
export function FieldDescription(props: FieldDescriptionProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.FieldDescription
			{...rest}
			{...withStyleX(() => fieldStyle().description(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `FieldError` props verbatim: `match` (`true` always, a validity key
 * such as `"valueMissing"` for that problem, omitted any problem), `children`
 * (omitted, the browser's message shows), `render`, the `<div>`'s attributes.
 * An error from the app is `match={!!error}` beside the field's `invalid`; one
 * `FieldError` per message (dedupe the app's messages first).
 */
export type FieldErrorProps = Omit<
	ComponentProps<typeof Sdk.FieldError>,
	keyof Styled
> &
	Styled

/**
 * The error under the control while the field shows as invalid, led by a
 * circle-alert glyph; it opens with the `moderate` spring (in a reserved room
 * it only fades).
 */
export function FieldError(props: FieldErrorProps) {
	const design = useFieldFrame()
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.FieldError
			{...rest}
			{...withStyleX(
				() =>
					fieldStyle({ reserveMessage: design?.reserveMessage() ?? 0 }).error(
						props.styles,
					),
				props,
			)}
		/>
	)
}

type FieldGroupOwn = Styled & {
	/** Pins the fields to one density step; omitted, they follow the size theme. */
	size?: FieldStyleOptions['size']
}

/**
 * UI SDK's `FieldGroup` props verbatim (`render`, `children`, the `<div>`'s
 * attributes).
 */
export type FieldGroupProps = Omit<
	ComponentProps<typeof Sdk.FieldGroup>,
	keyof FieldGroupOwn
> &
	FieldGroupOwn

/**
 * Stacks fields 12px apart, and is the container a responsive field measures.
 * It has no role: a field set names a group.
 */
export function FieldGroup(props: FieldGroupProps) {
	const rest = omit(props, 'size', 'styles', 'class', 'style')
	return (
		<Sdk.FieldGroup
			{...rest}
			{...withStyleX(
				() => fieldStyle({ size: props.size }).group(props.styles),
				props,
			)}
		/>
	)
}

export type {
	FieldDescriptionState,
	FieldErrorState,
	FieldState,
	ValidityKey,
} from '@ui-sdk/solid/field'
