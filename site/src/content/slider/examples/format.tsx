import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderFormat() {
	const [value, setValue] = createSignal(75)
	return (
		<div {...stylex.attrs(s.column)}>
			<Slider
				size="compact"
				value={value()}
				onValueChange={setValue}
				format={(v) => `${v}%`}
				label="Opacity"
			/>
		</div>
	)
}
