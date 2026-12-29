import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 320, maxWidth: '100%' } })

export default function InputInvalid() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field invalid>
				<FieldLabel>Work email address</FieldLabel>
				<FieldControl type="email" defaultValue="ada@anthropic" />
				<FieldError match>Enter a valid email address</FieldError>
			</Field>
		</div>
	)
}
