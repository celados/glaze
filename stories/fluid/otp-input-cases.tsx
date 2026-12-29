import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Field, FieldError, FieldLabel } from '../../src/components/field'
import {
	createOTPInputController,
	OTPInput,
} from '../../src/components/otp-input'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// OTP Input on UI SDK (docs/ui-sdk-migration/components/otp-input.md): each
// case is one of UI SDK's documented states with Glaze's look; the e2e is
// tests/storybook/otp-input.spec.ts and tests/conformance/otp-input.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** Six digits in two groups, in a Field; the code and its commit mirrored. */
export function OTPInputDefault() {
	const [value, setValue] = createSignal('')
	const [complete, setComplete] = createSignal('none')
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Verification code</FieldLabel>
				<OTPInput
					groups={[3, 3]}
					value={value()}
					onValueChange={(next) => setValue(next)}
					onValueCommit={(code) => setComplete(code)}
				/>
			</Field>
			<Readout name="value">{value()}</Readout>
			<Readout name="complete">{complete()}</Readout>
		</div>
	)
}

/** Four digits, filled, named by `aria-label`. */
export function OTPInputFilled() {
	return <OTPInput maxLength={4} defaultValue="1234" aria-label="PIN" />
}

/**
 * Groups that do not add up to `maxLength`: one slot per character still,
 * counts past it dropped, the slots left over a last group.
 */
export function OTPInputUnevenGroups() {
	return (
		<div {...stylex.attrs(s.column)}>
			<OTPInput maxLength={6} groups={[2]} aria-label="Short groups" />
			<OTPInput maxLength={6} groups={[4, 4]} aria-label="Long groups" />
		</div>
	)
}

/** Letters and digits (`pattern="alphanumeric"`), in groups of four. */
export function OTPInputAlphanumeric() {
	return (
		<OTPInput
			maxLength={8}
			groups={[4, 4]}
			pattern="alphanumeric"
			inputMode="text"
			aria-label="Recovery code"
		/>
	)
}

/** A field your code marks invalid: every slot rings in danger. */
export function OTPInputInvalid() {
	return (
		<Field invalid>
			<FieldLabel>Code</FieldLabel>
			<OTPInput defaultValue="123456" groups={[3, 3]} />
			<FieldError match>That code has expired.</FieldError>
		</Field>
	)
}

/** Disabled and read-only. */
export function OTPInputDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<OTPInput disabled defaultValue="123456" aria-label="Disabled code" />
			<OTPInput readOnly defaultValue="654321" aria-label="Read-only code" />
		</div>
	)
}

/** A native form: `name` submits the code; a partial one is too short. */
export function OTPInputForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<form
			{...stylex.attrs(s.column)}
			onSubmit={(event) => {
				event.preventDefault()
				setSubmitted(
					`code=${String(new FormData(event.currentTarget).get('code'))}`,
				)
			}}
		>
			<Field>
				<FieldLabel>Sign-in code</FieldLabel>
				<OTPInput name="code" required maxLength={4} />
				<FieldError />
			</Field>
			<div {...stylex.attrs(s.row)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Verify
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</form>
	)
}

/** A controller fills and clears the code from outside. */
export function OTPInputController() {
	const code = createOTPInputController()
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => code.setValue('987654')}
				>
					Fill
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => code.clear()}
				>
					Clear
				</button>
			</div>
			<OTPInput
				controller={code}
				aria-label="Controlled code"
				groups={[3, 3]}
			/>
		</div>
	)
}
