import { DateInput } from '@celados/glaze/date-input'
import { Field, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function DateInputDateAndTime() {
	return (
		<div {...stylex.props(s.column)}>
			<Field>
				<FieldLabel>Departure</FieldLabel>
				<DateInput granularity="minute" defaultValue="2026-11-02T14:30" />
			</Field>
		</div>
	)
}
