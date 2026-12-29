import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 176,
	},
})

export default function NumberInputStates() {
	return (
		<div {...stylex.props(s.column)}>
			<NumberInput defaultValue={4} disabled>
				<NumberInputGroup>
					<NumberInputControl aria-label="Columns" />
					<NumberInputDecrement />
					<NumberInputIncrement />
				</NumberInputGroup>
			</NumberInput>
			{/* Without step buttons: the arrow keys still step. */}
			<NumberInput defaultValue={2}>
				<NumberInputGroup>
					<NumberInputControl aria-label="Rows" />
				</NumberInputGroup>
			</NumberInput>
		</div>
	)
}
