import { Field, FieldLabel } from '@celados/glaze/field'
import { TimeInput } from '@celados/glaze/time-input'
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

export default function TimeInputStates() {
	return (
		<div {...stylex.props(s.column)}>
			<Field>
				<FieldLabel>Disabled</FieldLabel>
				<TimeInput disabled defaultValue="09:30" />
			</Field>
			<Field>
				<FieldLabel>Read-only</FieldLabel>
				<TimeInput readOnly defaultValue="09:30" />
			</Field>
		</div>
	)
}
