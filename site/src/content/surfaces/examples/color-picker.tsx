import { ColorPicker } from '@celados/glaze/color-picker'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	// Room under the picker for its format menu.
	ground: {
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'center',
		width: '100%',
		minHeight: 520,
		paddingBlock: 48,
		boxSizing: 'border-box',
	},
})

export default function SurfacesColorPicker() {
	// Open the format menu: it lands one surface above the picker's panel.
	return (
		<div {...stylex.props(s.ground)}>
			<ColorPicker aria-label="Fill" defaultValue="#6B97FF" />
		</div>
	)
}
