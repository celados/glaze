import {
	Field,
	FieldControl,
	FieldDescription,
	FieldLabel,
} from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldInput() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Username</FieldLabel>
				<FieldControl placeholder="ada" />
				<FieldDescription>
					Choose a unique username for your account.
				</FieldDescription>
			</Field>
		</div>
	)
}
