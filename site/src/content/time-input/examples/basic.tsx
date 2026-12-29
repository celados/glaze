import { Field, FieldLabel } from '@celados/glaze/field'
import { TimeInput } from '@celados/glaze/time-input'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function TimeInputBasic() {
	const [time, setTime] = createSignal<string | null>('09:30')
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Meeting time</FieldLabel>
				<TimeInput value={time()} onValueChange={setTime} />
			</Field>
		</div>
	)
}
