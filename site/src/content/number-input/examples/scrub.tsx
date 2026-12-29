import { Field, FieldLabel } from '@celados/glaze/field'
import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
	NumberInputScrubArea,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: '100%', maxWidth: 176 } })

export default function NumberInputScrub() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Field>
				<NumberInput
					defaultValue={200}
					min={0}
					max={1000}
					step={10}
					format={{ style: 'unit', unit: 'millisecond' }}
				>
					<NumberInputScrubArea pixelsPerStep={4}>
						<FieldLabel>Duration</FieldLabel>
					</NumberInputScrubArea>
					<NumberInputGroup>
						<NumberInputControl />
						<NumberInputDecrement />
						<NumberInputIncrement />
					</NumberInputGroup>
				</NumberInput>
			</Field>
		</div>
	)
}
