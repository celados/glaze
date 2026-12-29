import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '../../src/components/field'
import {
	createPasswordInputController,
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '../../src/components/password-input'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Password Input on UI SDK (docs/ui-sdk-migration/components/password-input.md):
// each case is one of UI SDK's documented states with Glaze's look; the e2e
// is tests/storybook/password-input.spec.ts and
// tests/conformance/password-input.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** In a Field, with a description; the visibility mirrored. */
export function PasswordInputDefault() {
	const [visible, setVisible] = createSignal('hidden')
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field name="password">
					<FieldLabel>Password</FieldLabel>
					<PasswordInput
						onVisibleChange={(next, details) =>
							setVisible(`${next ? 'shown' : 'hidden'} ${details.reason}`)
						}
					>
						<PasswordInputControl placeholder="At least 8 characters" />
						<PasswordInputToggle />
					</PasswordInput>
					<FieldDescription>Use at least 8 characters.</FieldDescription>
				</Field>
				<Readout name="visible">{visible()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** `defaultVisible`: shown at first; `autoComplete="new-password"`. */
export function PasswordInputVisible() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel>New password</FieldLabel>
				<PasswordInput
					defaultVisible
					defaultValue="correct horse"
					autoComplete="new-password"
				>
					<PasswordInputControl />
					<PasswordInputToggle />
				</PasswordInput>
			</Field>
		</DemoColumn>
	)
}

/** A field your code marks invalid. */
export function PasswordInputInvalid() {
	return (
		<DemoColumn>
			<Field invalid>
				<FieldLabel>Password</FieldLabel>
				<PasswordInput defaultValue="hunter2">
					<PasswordInputControl />
					<PasswordInputToggle />
				</PasswordInput>
				<FieldError match>That password is too short.</FieldError>
			</Field>
		</DemoColumn>
	)
}

/** Disabled (field and toggle) and read-only (the toggle still shows it). */
export function PasswordInputDisabled() {
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field>
					<FieldLabel>Disabled</FieldLabel>
					<PasswordInput disabled defaultValue="secret">
						<PasswordInputControl />
						<PasswordInputToggle />
					</PasswordInput>
				</Field>
				<Field>
					<FieldLabel>Read-only</FieldLabel>
					<PasswordInput readOnly defaultValue="secret">
						<PasswordInputControl />
						<PasswordInputToggle aria-label="Show read-only password" />
					</PasswordInput>
				</Field>
			</div>
		</DemoColumn>
	)
}

/**
 * A sign-in form: `name` submits the password, `required` blocks an empty one,
 * submitting hides a shown password, Reset restores. The label row carries a
 * "Forgot password?" link outside the field's name.
 */
export function PasswordInputForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					const data = new FormData(event.currentTarget)
					setSubmitted(`password=${String(data.get('password'))}`)
				}}
			>
				<Field>
					<FieldLabel
						action={{
							label: 'Forgot password?',
							render: (props) => <a {...props} href="#forgot" />,
						}}
					>
						Password
					</FieldLabel>
					<PasswordInput name="password" required>
						<PasswordInputControl />
						<PasswordInputToggle />
					</PasswordInput>
					<FieldError match="valueMissing">Enter your password.</FieldError>
				</Field>
				<div {...stylex.props(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Sign in
					</button>
					<button type="reset" {...button({ variant: 'secondary' })}>
						Reset
					</button>
				</div>
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/** No visible label: `aria-label` on the field, and a hidden-label action. */
export function PasswordInputHiddenLabel() {
	return (
		<DemoColumn>
			<Field>
				<FieldLabel
					visuallyHidden
					action={{
						label: 'Forgot password?',
						render: (props) => <a {...props} href="#forgot" />,
					}}
				>
					Password
				</FieldLabel>
				<PasswordInput>
					<PasswordInputControl placeholder="Password" />
					<PasswordInputToggle />
				</PasswordInput>
			</Field>
		</DemoColumn>
	)
}

/** A controller shows and fills the password from outside. */
export function PasswordInputController() {
	const password = createPasswordInputController()
	const [value, setValue] = createSignal('')
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<div {...stylex.props(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => password.toggleVisible()}
					>
						Toggle visibility
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => password.setValue('generated-Pa55')}
					>
						Generate
					</button>
				</div>
				<PasswordInput
					controller={password}
					value={value()}
					onValueChange={(next) => setValue(next)}
				>
					<PasswordInputControl aria-label="API key" />
					<PasswordInputToggle aria-label="Show API key" />
				</PasswordInput>
				<Readout name="value">{value()}</Readout>
			</div>
		</DemoColumn>
	)
}
