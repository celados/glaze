import { ColorPicker } from '@celados/glaze/color-picker'

export default function ColorPickerOklch() {
	return (
		<ColorPicker
			aria-label="Accent"
			defaultFormat="oklch"
			defaultValue="#6B97FF"
		/>
	)
}
