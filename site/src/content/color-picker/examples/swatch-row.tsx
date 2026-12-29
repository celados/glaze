import { ColorPickerPopover } from '@celados/glaze/color-picker'
import { colorSwatch } from '@celados/glaze/stylex/color-picker'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
})

const presets = [
	'#ef4444',
	'#f97316',
	'#eab308',
	'#22c55e',
	'#0ea5e9',
	'#6366f1',
]

export default function ColorPickerSwatchRow() {
	const [color, setColor] = createSignal('#7c3aed')
	return (
		<div role="group" aria-label="Background" {...stylex.attrs(s.row)}>
			<For each={presets}>
				{(preset) => (
					<button
						type="button"
						aria-label={preset}
						aria-pressed={color() === preset ? 'true' : 'false'}
						{...colorSwatch(preset)}
						onClick={() => setColor(preset)}
					/>
				)}
			</For>
			<ColorPickerPopover
				aria-label="Custom background"
				trigger="swatch"
				triggerLabel="Custom color"
				triggerSelected={!presets.includes(color())}
				value={color()}
				onValueChange={setColor}
			/>
		</div>
	)
}
