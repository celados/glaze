import {
	Field,
	FieldControl,
	FieldDescription,
	FieldLabel,
} from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldTextarea() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Feedback</FieldLabel>
				<FieldControl
					render={(props) => <textarea {...props} />}
					placeholder="What worked, what didn't?"
				/>
				<FieldDescription>It grows with your text.</FieldDescription>
			</Field>
		</div>
	)
}
