import { ColorPicker } from '@celados/glaze/color-picker'

export default function ColorPickerSwatches() {
	return (
		<ColorPicker
			aria-label="Label color"
			defaultValue="#6B97FF"
			swatches={[
				'#000000',
				'#FFFFFF',
				'#FF3B30',
				'#F0F0F0',
				'#E5E5E5',
				'#D0D0D0',
				'rgba(0,0,0,0.5)',
			]}
		/>
	)
}
