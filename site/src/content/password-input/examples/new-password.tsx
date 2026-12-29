import { Field, FieldLabel } from '@celados/glaze/field'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@celados/glaze/password-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function PasswordInputNew() {
	return (
		<div {...stylex.attrs(s.column)}>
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
		</div>
	)
}
