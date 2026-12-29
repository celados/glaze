import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const fields = [
	{
		label: 'Price',
		defaultValue: 24,
		min: 0,
		format: { style: 'currency', currency: 'USD' },
	},
	{
		label: 'Opacity',
		defaultValue: 0.25,
		min: 0,
		max: 1,
		format: { style: 'percent' },
	},
	{
		label: 'Duration',
		defaultValue: 200,
		min: 0,
		step: 50,
		format: { style: 'unit', unit: 'millisecond' },
	},
] satisfies {
	label: string
	defaultValue: number
	min?: number
	max?: number
	step?: number
	format: Intl.NumberFormatOptions
}[]

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 176,
	},
})

export default function NumberInputFormat() {
	return (
		<div {...stylex.attrs(s.column)}>
			<For each={fields}>
				{(field) => (
					<NumberInput
						defaultValue={field.defaultValue}
						min={field.min}
						max={field.max}
						step={field.step}
						format={field.format}
					>
						<NumberInputGroup>
							<NumberInputControl aria-label={field.label} />
							<NumberInputDecrement />
							<NumberInputIncrement />
						</NumberInputGroup>
					</NumberInput>
				)}
			</For>
		</div>
	)
}
