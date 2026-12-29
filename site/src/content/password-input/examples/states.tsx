import { Field, FieldError, FieldGroup, FieldLabel } from '@celados/glaze/field'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@celados/glaze/password-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function PasswordInputStates() {
	return (
		<div {...stylex.props(s.column)}>
			<FieldGroup>
				<Field invalid>
					<FieldLabel>Password</FieldLabel>
					<PasswordInput defaultValue="hunter2">
						<PasswordInputControl />
						<PasswordInputToggle />
					</PasswordInput>
					<FieldError match>That password is too short.</FieldError>
				</Field>
				<Field>
					<FieldLabel>Disabled</FieldLabel>
					<PasswordInput disabled defaultValue="secret">
						<PasswordInputControl />
						<PasswordInputToggle />
					</PasswordInput>
				</Field>
				<Field>
					<FieldLabel>Read-only</FieldLabel>
					<PasswordInput readOnly defaultValue="secret">
						<PasswordInputControl />
						<PasswordInputToggle aria-label="Show read-only password" />
					</PasswordInput>
				</Field>
			</FieldGroup>
		</div>
	)
}
