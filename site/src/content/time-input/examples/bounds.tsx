import { Field, FieldLabel } from '@celados/glaze/field'
import { TimeInput } from '@celados/glaze/time-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function TimeInputBounds() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Pickup</FieldLabel>
				<TimeInput min="09:00" max="17:30" defaultValue="18:00" />
			</Field>
		</div>
	)
}
