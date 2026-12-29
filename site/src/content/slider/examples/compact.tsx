import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderCompact() {
	const [value, setValue] = createSignal(25)
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				size="compact"
				value={value()}
				onValueChange={setValue}
				aria-label="Value"
			/>
		</div>
	)
}
