import { Field, FieldLabel } from '../../../../src/components/field'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '../../../../src/components/password-input'

export const claim = '[data-slot^="password-input"]'

export function Fixture() {
	return (
		<section data-testid="password-inputs">
			<form id="password-form" name="password-form" action="/form-echo">
				<Field>
					<FieldLabel>Password in form</FieldLabel>
					<PasswordInput name="password" defaultValue="s3cret">
						<PasswordInputControl />
						<PasswordInputToggle />
					</PasswordInput>
				</Field>
				<button type="submit">Save password</button>
			</form>
		</section>
	)
}
