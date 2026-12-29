import { DateInput } from '@celados/glaze/date-input'
import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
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

export default function DateInputBounds() {
	return (
		<div {...stylex.props(s.column)}>
			<Field>
				<FieldLabel>Check-in</FieldLabel>
				<DateInput max="2026-12-31" defaultValue="2027-01-04" />
				<FieldDescription>This year only.</FieldDescription>
			</Field>
			<Field>
				<FieldLabel>Meeting day</FieldLabel>
				<DateInput
					unavailable={{ weekday: [0, 6] }}
					defaultValue="2026-11-07"
				/>
				<FieldDescription>Weekdays only.</FieldDescription>
			</Field>
		</div>
	)
}
