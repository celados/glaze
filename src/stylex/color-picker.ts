import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	colorPickerTrackMarker,
	colorPickerStyles as s,
} from '../styles/color-picker.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { onPage } from '../styles/ground.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'
import { surfaceStyleList } from './surface'

// `@celados/glaze/stylex/color-picker`: the Color Picker look, one function
// per part, over UI SDK's color picker parts (`@celados/glaze/primitives/
// color-picker`). The raw styles are src/styles/color-picker.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <ColorPicker {...root()}>                          UI SDK's group; card()
//     <ColorPickerArea {...area()}>                    the square
//       <ColorPickerAreaCanvas {...canvas()} />        OKLCH and sRGB only
//       <ColorPickerAreaThumb {...areaThumb()} />
//     </ColorPickerArea>
//     <div {...rails()}>
//       <ColorPickerSlider channel="hue" {...slider(...hueRainbow)}>
//         <ColorPickerSliderThumb {...sliderThumb()} />
//       </ColorPickerSlider>
//       <ColorPickerSlider channel="alpha" {...alphaSlider()}>…</ColorPickerSlider>
//     </div>
//     <div {...fields()}>
//       <div {...row()}>
//         <MenuTrigger render={(p) => <button {...p} {...formatTrigger()}>HEX <svg {...formatChevron()} /></button>} />
//         <ColorPickerEyeDropper {...eyeDropper()}><svg {...eyeDropperIcon()} /></…>
//       </div>
//       <div {...row()}>
//         <span {...field()}><ColorPickerInput {...input()} /></span>
//         <span {...alphaField()}><ColorPickerChannelInput channel="alpha" {...alphaInput()} /><span {...suffix()}>%</span></span>
//       </div>
//     </div>
//     <ColorPickerSwatches {...swatches()}>            attachFluidHover, highlight: swatchHighlight()
//       <ColorPickerSwatchItem value="#ef4444" {...swatchItem()}><span {...swatchTile()} /></…>
//     </ColorPickerSwatches>
//   </ColorPicker>
//
// The popover form: `root(inline)` around Glaze's `PopoverTrigger` rendering a
// `<button {...swatchButton()}>` (the swatch trigger, UI SDK's
// `ColorPickerSwatch` as the button) or a `<button {...fieldTrigger()}>`
// holding `<ColorPickerSwatch {...triggerSwatch()}><span {...triggerTile()}
// />…</ColorPickerSwatch>`, and Glaze's `PopoverContent` with `popover()` and
// `popoverBody()` holding the panel at `bare()`. With a remove button the
// trigger is `<span {...removableField()}>` (attachFluidHover, axis x,
// highlight: segmentHighlight()) around the trigger as
// `<button {...segmentTrigger()}>` and `<button {...removeSegment()}>`; the
// panel anchors to the field.
//
// - A thumb, a tile and a preset fill themselves from UI SDK's
//   `--color-picker-color` (over a checkerboard); the square and the rails
//   paint `--color-area-background`, `--color-slider-spectrum` (hue) and
//   `--color-slider-background` (other channels).
// - The thumbs are positioned by UI SDK (inline `position: absolute` and a
//   percent); Glaze centers them on their point. The square and the rails carry
//   a marker their thumb reads: pressing either grows it, hovering lifts it.
// - `colorSwatch(color)` paints any `<button>` as a swatch (a preset row beside
//   the popover's swatch trigger); `aria-pressed="true"` or `data-selected`
//   rings it as chosen.

export type ColorPickerStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The standalone card's surface level on FF's ladder (1 is the page), at
	 * least 3. Omitted, 3.
	 */
	level?: number
}

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

type ColorPickerPart =
	| 'root'
	| 'card'
	| 'bare'
	| 'inline'
	| 'area'
	| 'canvas'
	| 'areaThumb'
	| 'rails'
	| 'slider'
	| 'alphaSlider'
	| 'hueRainbow'
	| 'sliderThumb'
	| 'fields'
	| 'row'
	| 'rowWithDropper'
	| 'rowWide'
	| 'span'
	| 'field'
	| 'alphaField'
	| 'input'
	| 'hexInput'
	| 'alphaInput'
	| 'suffix'
	| 'formatTrigger'
	| 'formatChevron'
	| 'formatContent'
	| 'eyeDropper'
	| 'eyeDropperSquare'
	| 'eyeDropperIcon'
	| 'swatches'
	| 'swatchItem'
	| 'swatchTile'
	| 'swatchHighlight'
	| 'swatchButton'
	| 'swatchButtonTile'
	| 'fieldTrigger'
	| 'removableField'
	| 'segmentTrigger'
	| 'removeSegment'
	| 'removeIcon'
	| 'segmentHighlight'
	| 'triggerLabel'
	| 'triggerSwatch'
	| 'triggerTile'
	| 'popover'
	| 'popoverBody'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function colorPickerStyleList(
	options: ColorPickerStyleOptions = {},
): Record<ColorPickerPart, StyleXStyles[]> {
	const size = options.size ? sizeThemes[options.size] : null
	const eyeDropper = buttonStyleList({ variant: 'ghost', iconOnly: true }).root
	return {
		root: ordered(size, s.root),
		// The standalone panel is a page surface on any ground (a tint or solid
		// region's ink would land on its raised fill): the page's roles, then
		// its own surface scope.
		card: ordered(
			...onPage,
			...surfaceStyleList({
				level: Math.max(3, options.level ?? 3),
				shadow: 1,
				scope: true,
			}),
			s.card,
		),
		bare: ordered(s.bare),
		inline: ordered(s.inline),
		area: ordered(colorPickerTrackMarker, s.area),
		canvas: ordered(s.canvas),
		areaThumb: ordered(s.thumb),
		rails: ordered(s.rails),
		slider: ordered(colorPickerTrackMarker, s.slider),
		alphaSlider: ordered(colorPickerTrackMarker, s.slider, s.alphaSlider),
		hueRainbow: ordered(s.hueRainbow),
		sliderThumb: ordered(s.thumb, s.sliderThumb),
		fields: ordered(s.fields),
		row: ordered(s.row),
		rowWithDropper: ordered(s.row, s.rowWithDropper),
		rowWide: ordered(s.row, s.rowWide),
		span: ordered(s.span),
		field: ordered(s.field),
		alphaField: ordered(s.field, s.fieldCentered),
		input: ordered(s.input),
		hexInput: ordered(s.input, s.inputHex),
		alphaInput: ordered(s.input, s.alphaInput),
		suffix: ordered(s.suffix),
		formatTrigger: ordered(s.formatTrigger),
		formatChevron: ordered(s.formatChevron),
		formatContent: ordered(s.formatContent),
		eyeDropper: ordered(...eyeDropper, s.eyeDropper),
		eyeDropperSquare: ordered(...eyeDropper, s.eyeDropper, s.eyeDropperSquare),
		eyeDropperIcon: ordered(s.eyeDropperIcon),
		swatches: ordered(s.swatches),
		swatchItem: ordered(s.swatchItem),
		swatchTile: ordered(s.swatchTile),
		swatchHighlight: ordered(fluidHoverStyles.highlight, s.swatchHighlight),
		swatchButton: ordered(size, s.swatchButton),
		swatchButtonTile: ordered(s.swatchButtonTile),
		fieldTrigger: ordered(
			...buttonStyleList({ variant: 'tertiary', leadingIcon: true }).root,
			size,
			s.fieldTrigger,
		),
		removableField: ordered(size, s.removableField),
		segmentTrigger: ordered(
			...buttonStyleList({ variant: 'ghost', leadingIcon: true }).root,
			size,
			s.fieldTrigger,
			s.segmentTrigger,
		),
		removeSegment: ordered(s.removeSegment),
		removeIcon: ordered(s.removeIcon),
		segmentHighlight: ordered(fluidHoverStyles.highlight, s.segmentHighlight),
		triggerLabel: ordered(s.triggerLabel),
		triggerSwatch: ordered(s.triggerSwatch),
		triggerTile: ordered(s.triggerTile),
		popover: ordered(s.popover),
		popoverBody: ordered(s.popoverBody),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ColorPickerPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Color Picker look as part functions, one per element of the structure
 * above: `const c = colorPickerStyle(); <ColorPicker
 * {...c.root()}><ColorPickerArea {...c.area()}><ColorPickerAreaThumb
 * {...c.areaThumb()} /></ColorPickerArea>…`. Two parts on one element compose
 * through `colorPickerStyleList` (the root and the card: `stylex.props(
 * ...list.root, ...list.card)`).
 */
export function colorPickerStyle(
	options?: ColorPickerStyleOptions,
): Record<ColorPickerPart, ColorPickerPartStyle> {
	const list = colorPickerStyleList(options)
	const parts = {} as Record<ColorPickerPart, ColorPickerPartStyle>
	for (const part of Object.keys(list) as ColorPickerPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}

/**
 * Paints a `<button>` as a color swatch: `color` (any CSS color) over the
 * checkerboard in a hairline, the same tile as `ColorPickerPopover`'s swatch
 * trigger, so a row of presets and the custom swatch line up. Mark the chosen
 * one with `aria-pressed="true"`: it takes the accent ring.
 *
 * `<button type="button" aria-label="Red" aria-pressed={value() === red}
 * {...colorSwatch(red)} onClick={() => setValue(red)} />`
 */
export function colorSwatch(
	color: string,
	options: Pick<ColorPickerStyleOptions, 'size'> = {},
	...styles: StyleArg[]
): StyleProps {
	return toSolid(
		stylex.props(
			...colorPickerStyleList(options).swatchButton,
			s.swatchButtonColor(color),
			...styles,
		),
	)
}
