import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const ampereRatings = [0.1, 0.5, 0.7, 1.1, 1.3]

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderNonUniform() {
	const [rating, setRating] = createSignal(0.7)
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				value={rating()}
				onValueChange={setRating}
				steps={ampereRatings}
				showSteps
				label="Rating"
				format={(v) => `${v} A`}
			/>
		</div>
	)
}
