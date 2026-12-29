import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderDefault() {
	const [value, setValue] = createSignal(2)
	return (
		<div {...stylex.attrs(s.column)}>
			<Slider
				size="default"
				label="Roundness"
				value={value()}
				onValueChange={setValue}
				min={0}
				max={4}
			/>
		</div>
	)
}
