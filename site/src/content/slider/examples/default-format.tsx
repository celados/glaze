import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const qualities = ['Off', 'Low', 'Medium', 'High', 'Ultra']

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderDefaultFormat() {
	const [value, setValue] = createSignal(2)
	return (
		<div {...stylex.attrs(s.column)}>
			<Slider
				size="default"
				label="Quality"
				value={value()}
				onValueChange={setValue}
				min={0}
				max={4}
				format={(v) => qualities[v] ?? String(v)}
			/>
		</div>
	)
}
