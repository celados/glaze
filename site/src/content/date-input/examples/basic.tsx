import { DateInput } from '@celados/glaze/date-input'
import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function DateInputBasic() {
	const [birthday, setBirthday] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Birthday</FieldLabel>
				<DateInput value={birthday()} onValueChange={setBirthday} />
				<FieldDescription>Month, day and year.</FieldDescription>
			</Field>
		</div>
	)
}
