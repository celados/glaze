import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import { text } from '@celados/glaze/stylex/text'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 176,
	},
	value: { margin: 0, lineHeight: 1.5, fontVariantNumeric: 'tabular-nums' },
})

export default function NumberInputBounds() {
	const [radius, setRadius] = createSignal<number | null>(8)
	return (
		<div {...stylex.props(s.column)}>
			<NumberInput
				value={radius()}
				onValueChange={setRadius}
				min={0}
				max={24}
				step={2}
			>
				<NumberInputGroup>
					<NumberInputControl aria-label="Corner radius" />
					<NumberInputDecrement />
					<NumberInputIncrement />
				</NumberInputGroup>
			</NumberInput>
			<p {...text({ tone: 'muted' }, s.value)}>Value: {radius() ?? 'empty'}</p>
		</div>
	)
}
