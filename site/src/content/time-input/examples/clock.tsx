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

export default function TimeInputClock() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>12-hour clock</FieldLabel>
				<TimeInput hourCycle={12} defaultValue="18:45" />
			</Field>
			<Field>
				<FieldLabel>24-hour clock</FieldLabel>
				<TimeInput hourCycle={24} defaultValue="18:45" />
			</Field>
			<Field>
				<FieldLabel>With seconds</FieldLabel>
				<TimeInput
					granularity="second"
					hourCycle={24}
					defaultValue="18:45:30"
				/>
			</Field>
		</div>
	)
}
