import { Field, FieldLabel } from '@celados/glaze/field'
import {
	NumberInput,
	NumberInputControl,
	NumberInputGroup,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function NumberInputLocale() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<FieldLabel>Distance</FieldLabel>
				<NumberInput
					defaultValue={1234.5}
					step={0.1}
					locale="de-DE"
					format={{ maximumFractionDigits: 2 }}
				>
					<NumberInputGroup>
						<NumberInputControl />
					</NumberInputGroup>
				</NumberInput>
			</Field>
		</div>
	)
}
