import { Checkbox } from '@celados/glaze/checkbox'
import { Field, FieldError, FieldGroup, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: 320, maxWidth: '100%' },
})

export default function CheckboxStates() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldGroup>
				<Field orientation="horizontal" invalid>
					<Checkbox required />
					<FieldLabel>I agree to the code of conduct</FieldLabel>
					<FieldError match>Required to join the event</FieldError>
				</Field>
				<Field orientation="horizontal" disabled>
					<Checkbox defaultChecked />
					<FieldLabel>Managed by your admin</FieldLabel>
				</Field>
			</FieldGroup>
		</div>
	)
}
