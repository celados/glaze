import { DatePicker } from '@celados/glaze/date-picker'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		width: 288,
		maxWidth: '100%',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
})

export default function DatePickerDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<DatePicker
				label="Disabled"
				triggerLabel="Choose disabled date"
				defaultValue="2026-10-16"
				disabled
			/>
			<DatePicker
				label="Read-only"
				triggerLabel="Choose read-only date"
				defaultValue="2026-10-16"
				readOnly
			/>
		</div>
	)
}
