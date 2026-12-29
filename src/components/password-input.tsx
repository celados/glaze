import type { JSX } from '@solidjs/web'

import * as Sdk from '@ui-sdk/solid/password-input'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'
import type { PasswordInputStyleOptions } from '../stylex/password-input'

import {
	ControlFrame,
	FrameTick,
	useFieldFrame,
} from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { passwordInputStyle } from '../stylex/password-input'
import { IconEye, IconEyeOff } from './icons'

// Password Input on UI SDK (docs/ui-sdk-migration/components/password-input.md):
// UI SDK's parts and model verbatim
// (`node_modules/@ui-sdk/solid/docs/components/password-input.md`). UI SDK owns
// the native password field, the show and hide toggle (focus and caret kept),
// hiding again on submit, reset and page hide, Caps Lock and the form; Glaze
// draws the box (the control frame, one look with every control in a Field)
// and the eye. Built from public layers only: `primitives/password-input`,
// `primitives/control-frame` and `stylex/password-input`.

type Styled = {
	/** StyleX overrides for the part, composed after Glaze's. */
	styles?: StyleArg
}

type PasswordInputOwn = Styled & {
	/** Pins the box to one density step; omitted, it follows the size theme. */
	size?: PasswordInputStyleOptions['size']
	/**
	 * How the box is drawn: `'bordered'` (default), `'borderless'`, or
	 * `'underline'` (editorial bottom rule only); omitted, inherits the
	 * enclosing `Field`'s `variant`.
	 */
	variant?: ControlVariant
}

/**
 * UI SDK's `PasswordInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/password-input.md`): `value`, `defaultValue`,
 * `onValueChange(value, details)`, `visible`, `defaultVisible`,
 * `onVisibleChange(visible, details)`, `autoComplete` (`"new-password"` when
 * creating one), `name`, `form`, `required`, `disabled`, `readOnly`,
 * `controller`, `debug`, `children` (a value or a function of the state) and
 * the element's own attributes; but `render`: Glaze renders the root as the
 * control frame's box (`primitives/control-frame`). A root of another element
 * uses `@ui-sdk/solid/password-input`.
 */
export type PasswordInputProps = Omit<
	ComponentProps<typeof Sdk.PasswordInput>,
	keyof PasswordInputOwn | 'render'
> &
	PasswordInputOwn

/**
 * The box around the password field and its toggle: a hairline ring, a hover
 * fill, the neutral focus ring, the danger ring while invalid. A press on its
 * padding focuses the field.
 */
export function PasswordInput(props: PasswordInputProps) {
	const field = useFieldFrame()
	const rest = omit(props, 'size', 'variant', 'styles', 'class', 'style')
	const variant = () => props.variant ?? field?.variant?.()
	return (
		<Sdk.PasswordInput
			{...rest}
			render={(attrs: JSX.HTMLAttributes<HTMLSpanElement>) => (
				<ControlFrame {...attrs} />
			)}
			{...withStyleX(
				() =>
					passwordInputStyle({ size: props.size, variant: variant() }).root(
						props.styles,
					),
				props,
			)}
		/>
	)
}

// The parts take their density from the root's size theme.
const look = passwordInputStyle()

/**
 * UI SDK's `PasswordInputControl` props verbatim: the `<input>`'s attributes
 * and handlers (`placeholder`, `id`, `aria-label`, …) and `render`. The form
 * options (`name`, `required`, `autoComplete`, …) are the root's.
 */
export type PasswordInputControlProps = Omit<
	ComponentProps<typeof Sdk.PasswordInputControl>,
	keyof Styled
> &
	Styled

/**
 * The password field, bare text inside the box (the browser's own reveal button
 * hidden). A Field's success tick follows it.
 */
export function PasswordInputControl(props: PasswordInputControlProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<>
			<Sdk.PasswordInputControl
				{...rest}
				data-frame-control=""
				{...withStyleX(() => look.control(props.styles), props)}
			/>
			<FrameTick {...look.tick()} path={look.tickPath()} />
		</>
	)
}

/**
 * UI SDK's `PasswordInputToggle` props verbatim (`render`, the `<button>`'s
 * attributes), but `children`: Glaze draws an eye, struck through while the
 * password shows. Named "Show password" unless `aria-label` says otherwise;
 * keep the name the same in both states (`aria-pressed` tells which).
 */
export type PasswordInputToggleProps = Omit<
	ComponentProps<typeof Sdk.PasswordInputToggle>,
	keyof Styled | 'children'
> &
	Styled

/**
 * Shows or hides the password: a quiet glyph button at the box's end. A pointer
 * press keeps the caret in the field; it stays usable while the field is
 * read-only.
 */
export function PasswordInputToggle(props: PasswordInputToggleProps) {
	const rest = omit(props, 'styles', 'class', 'style', 'aria-label')
	return (
		<Sdk.PasswordInputToggle
			{...rest}
			aria-label={props['aria-label'] ?? 'Show password'}
			{...withStyleX(() => look.toggle(props.styles), props)}
		>
			{(state: Sdk.PasswordInputState) => (
				<Show
					when={state.visible}
					fallback={<IconEye aria-hidden="true" {...look.toggleIcon()} />}
				>
					<IconEyeOff aria-hidden="true" {...look.toggleIcon()} />
				</Show>
			)}
		</Sdk.PasswordInputToggle>
	)
}

export {
	createPasswordInputController,
	type InputValueChangeReason,
	type PasswordInputController,
	type PasswordInputState,
	type PasswordInputVisibleChangeReason,
} from '@ui-sdk/solid/password-input'
