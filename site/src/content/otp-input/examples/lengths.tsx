import { OTPInput } from '@celados/glaze/otp-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
})

export default function OTPInputLengths() {
	return (
		<div {...stylex.attrs(s.column)}>
			<OTPInput maxLength={4} defaultValue="1234" aria-label="PIN" />
			<OTPInput
				maxLength={8}
				groups={[4, 4]}
				pattern="alphanumeric"
				inputMode="text"
				aria-label="Recovery code"
			/>
		</div>
	)
}
