import { OTPInput } from '../../../../src/components/otp-input'

export const claim = '[data-slot^="otp-input"]'

export function Fixture() {
	return (
		<section data-testid="otp-inputs">
			<form id="otp-form" name="otp-form" action="/form-echo">
				<OTPInput
					name="code"
					maxLength={4}
					defaultValue="1234"
					aria-label="Code in form"
				/>
				<button type="submit">Save code</button>
			</form>
		</section>
	)
}
