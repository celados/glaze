import { Field, FieldError, FieldLabel } from '@celados/glaze/field'
import { OTPInput } from '@celados/glaze/otp-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
})

export default function OTPInputStates() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field invalid>
				<FieldLabel>Code</FieldLabel>
				<OTPInput defaultValue="123456" groups={[3, 3]} />
				<FieldError match>That code has expired.</FieldError>
			</Field>
			<OTPInput disabled defaultValue="123456" aria-label="Disabled code" />
			<OTPInput readOnly defaultValue="654321" aria-label="Read-only code" />
		</div>
	)
}
