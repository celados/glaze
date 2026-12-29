import { DateInput } from '@celados/glaze/date-input'
import { Field, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function DateInputLocale() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Datum</FieldLabel>
				<DateInput locale="de-DE" defaultValue="2026-11-02" />
			</Field>
		</div>
	)
}
