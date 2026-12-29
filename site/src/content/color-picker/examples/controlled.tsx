import { ColorPicker } from '@celados/glaze/color-picker'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
	},
	note: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		fontVariantNumeric: 'tabular-nums',
	},
})

export default function ColorPickerControlled() {
	const [color, setColor] = createSignal('#6B97FF')
	return (
		<div {...stylex.props(s.column)}>
			<ColorPicker
				aria-label="Highlight"
				value={color()}
				onValueChange={setColor}
			/>
			<p {...stylex.props(s.note)}>Current: {color()}</p>
		</div>
	)
}
