import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: '100%', maxWidth: 176 } })

export default function NumberInputField() {
	return (
		<div {...stylex.props(s.column)}>
			<Field>
				<FieldLabel>Seats</FieldLabel>
				<NumberInput defaultValue={5} min={1} max={50}>
					<NumberInputGroup>
						<NumberInputControl />
						<NumberInputDecrement />
						<NumberInputIncrement />
					</NumberInputGroup>
				</NumberInput>
				<FieldDescription>One seat per person who edits.</FieldDescription>
			</Field>
		</div>
	)
}
