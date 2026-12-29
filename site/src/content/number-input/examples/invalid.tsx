import { Field, FieldError, FieldGroup, FieldLabel } from '@celados/glaze/field'
import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function NumberInputInvalid() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldGroup>
				<Field invalid>
					<FieldLabel>Guests</FieldLabel>
					<NumberInput defaultValue={14} max={12}>
						<NumberInputGroup>
							<NumberInputControl />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
					<FieldError match>The room seats 12.</FieldError>
				</Field>
				<Field>
					<FieldLabel>Read-only</FieldLabel>
					<NumberInput defaultValue={3} readOnly>
						<NumberInputGroup>
							<NumberInputControl />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
				</Field>
			</FieldGroup>
		</div>
	)
}
