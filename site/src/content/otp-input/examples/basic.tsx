import { Field, FieldLabel } from '@celados/glaze/field'
import { OTPInput } from '@celados/glaze/otp-input'
import { createSignal } from 'solid-js'

export default function OTPInputBasic() {
	const [code, setCode] = createSignal('')
	return (
		<Field>
			<FieldLabel>Verification code</FieldLabel>
			<OTPInput groups={[3, 3]} value={code()} onValueChange={setCode} />
		</Field>
	)
}
