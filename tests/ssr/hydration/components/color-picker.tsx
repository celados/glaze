import { createSignal } from 'solid-js'

import {
	ColorPicker,
	ColorPickerPopover,
} from '../../../../src/components/color-picker'

export const claim = '[data-slot^="color-picker"]'

export function Fixture() {
	const [value, setValue] = createSignal('#0ea5e9')
	return (
		<section data-testid="color-pickers">
			<form>
				<ColorPicker
					aria-label="Brand color"
					name="brand"
					swatches={['#ef4444', '#22c55e']}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
			</form>
			<output data-testid="color-picker-value">{value()}</output>
			<ColorPickerPopover
				aria-label="Custom background"
				trigger="swatch"
				triggerLabel="Custom color"
				name="background"
				defaultValue="#7c3aed"
			/>
		</section>
	)
}
