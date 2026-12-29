import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderRange() {
	const [range, setRange] = createSignal([25, 75])
	return (
		<div {...stylex.attrs(s.column)}>
			<Slider aria-label="Range" value={range()} onValueChange={setRange} />
		</div>
	)
}
