import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function SliderDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Slider size="compact" value={50} disabled aria-label="Locked" />
		</div>
	)
}
