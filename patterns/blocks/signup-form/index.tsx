import type { JSX } from '@solidjs/web'

import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import { IconLock, IconMail, IconUser } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@celados/glaze/password-input'
import { controlFrameStyle } from '@celados/glaze/stylex/control-frame'
import * as stylex from '@stylexjs/stylex'
import {
	createMemo,
	createSignal,
	createUniqueId,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import { StatefulButton } from '../../effects/stateful-button'
import { attachSignUp } from './motion'
import { signUpStyles as s } from './styles'
import {
	emptySignUpValues,
	passwordStrength,
	validateSignUp,
	type SignUpValues,
	type SignUpErrors,
} from './utils'
export { passwordStrength }
export type { SignUpValues, SignUpErrors }
export type SignUpStatus = 'idle' | 'loading' | 'success' | 'error'
export type SignUpFormClassNames = Partial<
	Record<
		| 'root'
		| 'header'
		| 'title'
		| 'description'
		| 'fields'
		| 'strength'
		| 'terms'
		| 'submit'
		| 'footer',
		string
	>
>
export type SignUpFormProps = {
	values?: SignUpValues
	defaultValues?: Partial<SignUpValues>
	onValuesChange?: (values: SignUpValues) => void
	onSubmit?: (values: SignUpValues) => void | Promise<void>
	validate?: (values: SignUpValues) => SignUpErrors
	status?: SignUpStatus
	errorMessage?: string
	title?: JSX.Element
	description?: JSX.Element
	submitLabel?: string
	footer?: JSX.Element
	strengthMeter?: boolean
	class?: string
	classNames?: SignUpFormClassNames
}
const frame = controlFrameStyle()

type SignUpPasswordProps = {
	label: string
	placeholder: string
	visible: boolean
	onVisibleChange: (visible: boolean) => void
	disabled: boolean
	value: string
	onValueChange: (value: string) => void
	onBlur: () => void
	error?: string
	success?: boolean
}

/**
 * A new password in a Field: the label, the box with a lock glyph and the
 * show/hide eye, and the reserved error line. Both passwords share one
 * `visible`, so the eye shows or hides them together.
 */
function SignUpPassword(props: SignUpPasswordProps) {
	return (
		<Field
			disabled={props.disabled}
			invalid={props.error ? true : undefined}
			reserveMessage
			success={props.success}
		>
			<FieldLabel>{props.label}</FieldLabel>
			<PasswordInput
				autoComplete="new-password"
				visible={props.visible}
				onVisibleChange={(visible) => props.onVisibleChange(visible)}
				disabled={props.disabled}
				value={props.value}
				onValueChange={(value) => props.onValueChange(value)}
			>
				<IconLock aria-hidden="true" {...frame.icon()} />
				<PasswordInputControl
					placeholder={props.placeholder}
					onBlur={() => props.onBlur()}
				/>
				<PasswordInputToggle />
			</PasswordInput>
			<FieldError match={!!props.error}>{props.error}</FieldError>
		</Field>
	)
}

export function SignUpForm(props: SignUpFormProps) {
	const id = createUniqueId(),
		[internal, setInternal] = createSignal(
			untrack(() => ({ ...emptySignUpValues, ...props.defaultValues })),
		),
		[internalStatus, setStatus] = createSignal<SignUpStatus>('idle'),
		[reveal, setReveal] = createSignal(false),
		[touched, setTouched] = createSignal<
			Partial<Record<keyof SignUpValues, boolean>>
		>({})
	const values = () => props.values ?? internal(),
		status = () => props.status ?? internalStatus(),
		busy = () => status() === 'loading'
	const errors = createMemo(() => (props.validate ?? validateSignUp)(values())),
		strength = createMemo(() => passwordStrength(values().password))
	let alive = true,
		pending = false
	onCleanup(() => {
		alive = false
	})
	const setValue = <K extends keyof SignUpValues>(
		key: K,
		value: SignUpValues[K],
	) => {
		const next = { ...values(), [key]: value }
		if (props.values === undefined) {
			setInternal(next)
			if (props.status === undefined)
				setStatus((current) =>
					current === 'success' || current === 'error' ? 'idle' : current,
				)
		}
		props.onValuesChange?.(next)
	}
	const touch = (key: keyof SignUpValues) =>
		setTouched((current) => ({ ...current, [key]: true }))
	const error = (key: keyof SignUpValues) =>
		touched()[key] ? errors()[key] : undefined
	const valid = (key: keyof SignUpValues) =>
		Boolean(touched()[key]) && !errors()[key] && Boolean(values()[key])
	const submit = async (event: SubmitEvent) => {
		event.preventDefault()
		if (pending || busy()) return
		setTouched({
			name: true,
			email: true,
			password: true,
			confirmPassword: true,
			terms: true,
		})
		if (Object.keys(errors()).length || !props.onSubmit) return
		pending = true
		if (props.status === undefined) setStatus('loading')
		try {
			await props.onSubmit({ ...values() })
			if (alive && props.status === undefined) setStatus('success')
		} catch {
			if (alive && props.status === undefined) setStatus('error')
		} finally {
			pending = false
		}
	}
	const attach = motion(attachSignUp)
	const attrs = (part: keyof SignUpFormClassNames) => {
		const base = stylex.props(s[part])
		return {
			...base,
			class: [
				base.class,
				props.classNames?.[part],
				part === 'root' ? props.class : undefined,
			],
		}
	}
	const title = () =>
			props.title === undefined ? 'Create your account' : props.title,
		description = () =>
			props.description === undefined
				? 'Start building in under a minute.'
				: props.description
	return (
		<form ref={attach} novalidate onSubmit={submit} {...attrs('root')}>
			<Show when={title() || description()}>
				<div {...attrs('header')}>
					<Show when={title()}>
						<h2 {...attrs('title')}>{title()}</h2>
					</Show>
					<Show when={description()}>
						<p {...attrs('description')}>{description()}</p>
					</Show>
				</div>
			</Show>
			<div {...attrs('fields')}>
				<Field
					disabled={busy()}
					invalid={error('name') ? true : undefined}
					reserveMessage
					success={valid('name')}
				>
					<FieldLabel>Name</FieldLabel>
					<FieldControl
						autocomplete="name"
						placeholder="Ada Lovelace"
						icon={IconUser}
						value={values().name}
						onInput={(event) => setValue('name', event.currentTarget.value)}
						onBlur={() => touch('name')}
					/>
					<FieldError match={!!error('name')}>{error('name')}</FieldError>
				</Field>
				<Field
					disabled={busy()}
					invalid={error('email') ? true : undefined}
					reserveMessage
					success={valid('email')}
				>
					<FieldLabel>Email</FieldLabel>
					<FieldControl
						type="email"
						inputmode="email"
						autocomplete="email"
						placeholder="you@example.com"
						icon={IconMail}
						value={values().email}
						onInput={(event) => setValue('email', event.currentTarget.value)}
						onBlur={() => touch('email')}
					/>
					<FieldError match={!!error('email')}>{error('email')}</FieldError>
				</Field>
				<div {...stylex.props(s.password)}>
					<SignUpPassword
						label="Password"
						placeholder="At least 8 characters"
						visible={reveal()}
						onVisibleChange={setReveal}
						disabled={busy()}
						value={values().password}
						onValueChange={(next) => setValue('password', next)}
						onBlur={() => touch('password')}
						error={error('password')}
					/>
					<div
						data-form-presence="strength"
						data-present={
							(props.strengthMeter ?? true) && values().password.length > 0
								? 'true'
								: 'false'
						}
						{...attrs('strength')}
					>
						<div {...stylex.props(s.barRow)} aria-hidden="true">
							<For each={[0, 1, 2, 3]}>
								{(index) => (
									<span {...stylex.props(s.track)}>
										<span
											data-strength-bar
											data-filled={index < strength() ? 'true' : 'false'}
											{...stylex.props(
												s.fill,
												strength() < 2
													? s.weak
													: strength() === 2
														? s.fair
														: strength() === 3
															? s.good
															: s.strong,
											)}
										/>
									</span>
								)}
							</For>
						</div>
						<p aria-live="polite" {...stylex.props(s.strengthLabel)}>
							Password strength:{' '}
							{['Too short', 'Weak', 'Fair', 'Good', 'Strong'][strength()]}
						</p>
					</div>
				</div>
				<SignUpPassword
					label="Confirm password"
					placeholder="Re-enter your password"
					visible={reveal()}
					onVisibleChange={setReveal}
					disabled={busy()}
					value={values().confirmPassword}
					onValueChange={(next) => setValue('confirmPassword', next)}
					onBlur={() => touch('confirmPassword')}
					error={error('confirmPassword')}
					success={valid('confirmPassword')}
				/>
			</div>
			<div {...attrs('terms')}>
				<Checkbox
					checked={values().terms}
					disabled={busy()}
					onCheckedChange={(checked) => {
						setValue('terms', checked === true)
						touch('terms')
					}}
					label="I agree to the Terms and Privacy Policy"
					aria-describedby={error('terms') ? `${id}-terms-error` : undefined}
				/>
				<p
					id={`${id}-terms-error`}
					role={error('terms') ? 'alert' : undefined}
					data-form-presence="terms"
					data-message={error('terms') ?? ''}
					data-present={error('terms') ? 'true' : 'false'}
					{...stylex.props(s.termsError)}
				/>
			</div>
			<p
				id={`${id}-form-error`}
				role={status() === 'error' && props.errorMessage ? 'alert' : undefined}
				data-form-presence="error"
				data-message={props.errorMessage ?? ''}
				data-present={
					status() === 'error' && props.errorMessage ? 'true' : 'false'
				}
				{...stylex.props(s.formError)}
			/>
			<StatefulButton
				type="submit"
				state={status()}
				loadingText="Creating account"
				successText="Account created"
				errorText="Try again"
				styles={s.submit}
				class={props.classNames?.submit}
			>
				{props.submitLabel ?? 'Create account'}
			</StatefulButton>
			<Show when={props.footer}>
				<div {...attrs('footer')}>{props.footer}</div>
			</Show>
		</form>
	)
}
