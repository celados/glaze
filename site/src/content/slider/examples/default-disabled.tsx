import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderDefaultDisabled() {
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				size="default"
				label="Roundness"
				value={2}
				min={0}
				max={4}
				disabled
			/>
		</div>
	)
}
