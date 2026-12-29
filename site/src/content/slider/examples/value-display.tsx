import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 288,
		maxWidth: '100%',
	},
})

export default function SliderValueDisplay() {
	const [left, setLeft] = createSignal(40)
	const [right, setRight] = createSignal(60)
	const [zoom, setZoom] = createSignal(50)
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				value={left()}
				onValueChange={setLeft}
				valuePosition="left"
				label="Volume"
			/>
			<Slider
				value={right()}
				onValueChange={setRight}
				valuePosition="right"
				label="Volume"
			/>
			<Slider
				value={zoom()}
				onValueChange={setZoom}
				valuePosition="tooltip"
				aria-label="Zoom"
			/>
		</div>
	)
}
