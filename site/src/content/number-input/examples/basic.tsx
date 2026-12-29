import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: '100%', maxWidth: 176 } })

export default function NumberInputBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<NumberInput defaultValue={3} min={1}>
				<NumberInputGroup>
					<NumberInputControl aria-label="Seats" />
					<NumberInputDecrement />
					<NumberInputIncrement />
				</NumberInputGroup>
			</NumberInput>
		</div>
	)
}
