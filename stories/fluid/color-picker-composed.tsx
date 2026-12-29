import {
	colorPickerStyle,
	colorPickerStyleList,
} from '@celados/glaze/stylex/color-picker'
import * as stylex from '@stylexjs/stylex'
import {
	ColorPicker,
	ColorPickerArea,
	ColorPickerAreaThumb,
	ColorPickerChannelInput,
	ColorPickerInput,
	ColorPickerSlider,
	ColorPickerSliderThumb,
	ColorPickerSwatch,
} from '@ui-sdk/solid/color-picker'

import { ColorPickerPopover } from '../../src/components/color-picker'
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '../../src/components/popover'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a color picker built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/color-picker`), the look (`stylex/color-picker`)
// and Glaze's Popover, opened from a swatch (UI SDK's Popover recipe), with a
// vertical arrangement of its own (no format menu, the field and the alpha
// percent side by side). The pre-bound `ColorPickerPopover` sits beside it;
// tests/storybook/color-picker.spec.ts checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

export function ColorPickerComposed() {
	const c = colorPickerStyle()
	const list = colorPickerStyleList()
	return (
		<div {...stylex.attrs(s.row)}>
			<ColorPicker
				aria-label="Composed"
				defaultValue="#22c55e"
				{...c.root(...list.inline)}
			>
				<Popover>
					<PopoverTrigger
						aria-label="Composed color"
						render={(trigger) => (
							<button {...trigger} {...c.swatchButton()}>
								<ColorPickerSwatch {...c.swatchButtonTile()} />
							</button>
						)}
					/>
					<PopoverContent
						align="start"
						styles={list.popover}
						contentStyles={list.popoverBody}
					>
						<div {...c.root(...list.bare)}>
							<ColorPickerArea {...c.area()}>
								<ColorPickerAreaThumb {...c.areaThumb()} />
							</ColorPickerArea>
							<div {...c.rails()}>
								<ColorPickerSlider channel="hue" {...c.slider()}>
									<ColorPickerSliderThumb {...c.sliderThumb()} />
								</ColorPickerSlider>
								<ColorPickerSlider channel="alpha" {...c.alphaSlider()}>
									<ColorPickerSliderThumb {...c.sliderThumb()} />
								</ColorPickerSlider>
							</div>
							<div {...c.row()}>
								<span {...c.field()}>
									<ColorPickerInput
										aria-label="Composed hex"
										{...c.hexInput()}
									/>
								</span>
								<span {...c.alphaField()}>
									<ColorPickerChannelInput
										channel="alpha"
										aria-label="Composed alpha"
										size={3}
										{...c.alphaInput()}
									/>
									<span aria-hidden="true" {...c.suffix()}>
										%
									</span>
								</span>
							</div>
						</div>
					</PopoverContent>
				</Popover>
			</ColorPicker>
			<ColorPickerPopover
				aria-label="Pre-bound"
				trigger="swatch"
				triggerLabel="Pre-bound color"
				inputLabel="Pre-bound hex"
				defaultValue="#22c55e"
			/>
		</div>
	)
}
