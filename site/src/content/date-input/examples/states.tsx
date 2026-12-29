import { DateInput } from '@celados/glaze/date-input'
import { Field, FieldError, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		width: 288,
		maxWidth: '100%',
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
	},
})

export default function DateInputStates() {
	return (
		<div {...stylex.props(s.column)}>
			<Field invalid>
				<FieldLabel>Due date</FieldLabel>
				<DateInput defaultValue="2026-11-02" />
				<FieldError match>That date is taken.</FieldError>
			</Field>
			<Field>
				<FieldLabel>Disabled</FieldLabel>
				<DateInput disabled defaultValue="2026-11-02" />
			</Field>
			<Field>
				<FieldLabel>Read-only</FieldLabel>
				<DateInput readOnly defaultValue="2026-11-02" />
			</Field>
		</div>
	)
}
