import { DatePicker } from '@celados/glaze/date-picker'
import { Field, FieldError, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function DatePickerInvalid() {
	return (
		<div {...stylex.props(s.column)}>
			<Field invalid>
				<FieldLabel>Renewal</FieldLabel>
				<DatePicker defaultValue="2026-09-30" />
				<FieldError match>The renewal can't be in the past.</FieldError>
			</Field>
		</div>
	)
}
