import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderScrubber() {
	const [value, setValue] = createSignal(50)
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				size="default"
				variant="scrubber"
				label="Volume"
				value={value()}
				onValueChange={setValue}
				format={(v) => `${v}%`}
			/>
		</div>
	)
}
