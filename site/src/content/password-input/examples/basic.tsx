import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@celados/glaze/password-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function PasswordInputBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<Field>
				<FieldLabel>Password</FieldLabel>
				<PasswordInput name="password">
					<PasswordInputControl placeholder="At least 8 characters" />
					<PasswordInputToggle />
				</PasswordInput>
				<FieldDescription>Use at least 8 characters.</FieldDescription>
			</Field>
		</div>
	)
}
