import { ColorPicker } from '@celados/glaze/color-picker'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 24 },
})

export default function ColorPickerOptions() {
	return (
		<div {...stylex.props(s.row)}>
			<ColorPicker
				aria-label="Opaque color"
				alpha={false}
				defaultValue="#22c55e"
			/>
			<ColorPicker
				aria-label="Hex only"
				formats={['hex']}
				defaultValue="#a855f7"
			/>
		</div>
	)
}
