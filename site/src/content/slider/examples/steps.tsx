import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderSteps() {
	const [quarters, setQuarters] = createSignal(50)
	const [tenths, setTenths] = createSignal(50)
	return (
		<div {...stylex.attrs(s.column)}>
			<Slider
				value={quarters()}
				onValueChange={setQuarters}
				step={25}
				showSteps
				aria-label="Quarters"
			/>
			<Slider
				value={tenths()}
				onValueChange={setTenths}
				step={10}
				showSteps
				aria-label="Tenths"
			/>
		</div>
	)
}
