import { Field, FieldError, FieldLabel } from '@celados/glaze/field'
import { OTPInput } from '@celados/glaze/otp-input'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	form: { display: 'flex', flexDirection: 'column', gap: 12 },
	row: { display: 'flex', alignItems: 'center', gap: 8 },
})

export default function OTPInputForm() {
	const [submitted, setSubmitted] = createSignal('')
	return (
		<form
			{...stylex.props(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				const data = new FormData(event.currentTarget)
				setSubmitted(`code=${String(data.get('code'))}`)
			}}
		>
			<Field>
				<FieldLabel>Sign-in code</FieldLabel>
				<OTPInput name="code" required maxLength={4} />
				<FieldError />
			</Field>
			<div {...stylex.props(s.row)}>
				<button type="submit" {...button()}>
					Verify
				</button>
				<output>{submitted()}</output>
			</div>
		</form>
	)
}
