import { Field, FieldError, FieldLabel } from '@celados/glaze/field'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@celados/glaze/password-input'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 288,
		maxWidth: '100%',
	},
})

export default function PasswordInputForm() {
	return (
		<form
			{...stylex.props(s.form)}
			onSubmit={(event) => event.preventDefault()}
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
			<button type="submit" {...button()}>
				Sign in
			</button>
		</form>
	)
}
