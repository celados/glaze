import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { sliderMarker, sliderStyles as s } from '../styles/slider.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/slider`: the Fluid Functionalism Slider look in FF's
// two designs, one function per part. The raw styles are
// src/styles/slider.stylex.ts. Part names are by role; `look` picks each
// part's styles for the design.
//
// The structure the selectors assume (the contract). `look: 'track'` (FF's
// compact design: a knob per value on a pill):
//
//   <Slider {...root()}>                            UI SDK's group
//     <SliderValue {...value()}>…</SliderValue>     optional, before or after
//     <div {...area()}>                             the hover target
//       <SliderControl {...control()}>              the press target
//         <div aria-hidden="true" {...rail()}>      the visible pill
//           <div data-slot="slider-preview" {...preview()} />
//         </div>
//         <div aria-hidden="true" data-slot="slider-tooltip" {...tip()}>
//           <div {...tipInner()}><span {...bubble()} /></div>
//         </div>                                    optional: the hover value
//         <div aria-hidden="true" {...steps()}>     optional: a dot per step
//           <span {...stepCell(sliderStepAt(f))}>
//             <span data-slot="slider-step" {...step()} />
//           </span>
//         </div>
//         <SliderTrack {...track()}>
//           <SliderIndicator {...fill()} />
//           <SliderThumb {...thumb()} index={0}>    one per value
//             <div aria-hidden="true" data-slot="slider-tooltip" {...thumbTip()}>
//               <div {...thumbTipInner()}><span {...bubble()}>40</span></div>
//             </div>                                optional: `valuePosition: 'tooltip'`
//           </SliderThumb>
//         </SliderTrack>
//       </SliderControl>
//     </div>
//   </Slider>
//
// The track look's value, click to edit (Glaze's own; any text works): the
// value's cells stack in one grid cell, `valueReserve` copies (the widest
// values, `aria-hidden`) hold the width, `valueCell` holds `label()` ("Volume:"),
// the value text (`valueEdit`) and a `separator` between range ends; editing,
// `editor()` holds the reserves and an `editorRow()` with the `editorInput()`.
//
// `look: 'pips'` or `'scrubber'` (FF's default-density row, one horizontal
// value):
//
//   <Slider {...root()}>
//     <SliderControl {...control()}>
//       <div aria-hidden="true" data-slot="slider-tooltip" {...tip()}>…</div>
//       <div {...rail()}>                          the 32px bordered row
//         <div data-slot="slider-preview" {...preview()} />
//         <div aria-hidden="true" {...steps()}>    pips only: a dot per step
//           <div {...stepCell(sliderStepAt(f))}>
//             <div data-slot="slider-step" {...step()} />
//           </div>
//         </div>
//         <div aria-hidden="true" {...occluders()}>  pips only: copies on the
//           <span {...occluder()}>Volume</span>      page background keep the
//           <span {...occluderValue()}>40</span>     pips off the words
//         </div>
//         <SliderTrack {...track()}>
//           <SliderIndicator {...fill()} />
//           <SliderThumb {...thumb()} index={0} /> the handle line
//         </SliderTrack>
//         <div {...labels()}>                      the label and the value
//           <span data-slot="slider-label" {...label()}>Volume</span>
//           <div {...spacer()} />                  scrubber only
//           <SliderValue {...value()} />
//         </div>
//       </div>
//     </SliderControl>
//   </Slider>
//
// - States are UI SDK's attributes: `data-orientation`, `data-disabled`,
//   `data-dragging` on the root and the thumbs. The root carries the slider
//   marker. Its `data-mouse-hover` lights the row's text and line, shows the
//   thumb bubbles and grows the dots.
// - UI SDK places the thumbs and the fill with inline percentages of its
//   track; the root's `--glaze-slider-*` properties carry what a percentage
//   cannot (the pips' fill edge, the handle offsets, the dots the fill
//   covers): pass the value as `fraction` (from UI SDK's state, 0 to 1 of the
//   travel). `sliderStepAt(f)` places a step at `f` of the travel.
// - The hover preview, the hover bubble and a press on the track springing the
//   thumb are `createSliderPointer` (`@celados/glaze/motion/slider`): it writes
//   the `preview` and `tip` elements and the root's `data-track-press`, which
//   keeps the travel transition on while UI SDK reports `data-dragging`.
//   Everything else is CSS.

export type SliderLook = 'track' | 'pips' | 'scrubber'

/** Where the `track` look shows the value. */
export type SliderValuePosition =
	| 'left'
	| 'right'
	| 'top'
	| 'bottom'
	| 'tooltip'

export type SliderStyleOptions = {
	/**
	 * `track` (FF's compact design, any value count and either orientation) or
	 * the rows `pips` and `scrubber` (one horizontal value). Omitted, `track`.
	 */
	look?: SliderLook
	/** The track look stands up. Omitted, horizontal. */
	orientation?: 'horizontal' | 'vertical'
	/**
	 * The track look: where the value sits, which sizes the area (`left` and
	 * `right` share a row, `tooltip` leaves room above). Omitted, `left`.
	 */
	valuePosition?: SliderValuePosition
	/** Two or more thumbs: the fill spans them, the steps show outside. */
	range?: boolean
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle; it colors the focus ring.
	 * The fill stays FF's neutral whatever the color: a selection, never the
	 * brand. Omitted, the region's brand.
	 */
	color?: Color
	/**
	 * The ink for the value: the `track` look's fill, the rows' handle line
	 * (FF's soft fill reads about 1.2:1 against the rail; the ink clears 3:1).
	 */
	highContrast?: boolean
	/** The knob's color on the track look (a CSS color). */
	thumbColor?: string
	/** A 1px edge around the knob on the track look (a CSS color). */
	thumbBorderColor?: string
	/**
	 * The value as fractions of the travel (0 to 1): the first and last thumb,
	 * and whether the first sits at `min`. Omitted, all 0.
	 */
	fraction?: { first: number; last: number; atMin?: boolean }
	/** The rows: the width the value keeps, in characters (FF: `format(max)`). */
	valueChars?: number
}

type SliderPart =
	| 'root'
	| 'value'
	| 'label'
	| 'valueReserve'
	| 'valueCell'
	| 'valueEdit'
	| 'separator'
	| 'editor'
	| 'editorRow'
	| 'editorInput'
	| 'area'
	| 'control'
	| 'rail'
	| 'preview'
	| 'tip'
	| 'tipInner'
	| 'bubble'
	| 'thumbTip'
	| 'thumbTipInner'
	| 'steps'
	| 'stepCell'
	| 'step'
	| 'occluders'
	| 'occluder'
	| 'occluderValue'
	| 'track'
	| 'fill'
	| 'thumb'
	| 'labels'
	| 'spacer'

/** Places a step (`stepCell`) at `fraction` of the travel, 0 to 1. */
export const sliderStepAt = (fraction: number): StyleXStyles =>
	s.dotAt(fraction) as unknown as StyleXStyles

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`sliderStyleList(options).rail`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function sliderStyleList(
	options: SliderStyleOptions = {},
): Record<SliderPart, StyleXStyles[]> {
	const look = options.look ?? 'track'
	const track = look === 'track'
	const pips = look === 'pips'
	const vertical = track && options.orientation === 'vertical'
	const position = options.valuePosition ?? 'left'
	const inline = !vertical && (position === 'left' || position === 'right')
	const fraction = options.fraction ?? { first: 0, last: 0 }
	const chars =
		options.valueChars !== undefined ? s.minCh(options.valueChars) : null
	const rowText = [s.rowText, chars]
	return {
		root: [
			sliderMarker,
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
			s.value(fraction.first, fraction.last, fraction.atMin ? 1 : 0),
			track && s.rootTrack,
			track && inline && s.rootInline,
			vertical && s.rootVertical,
			options.thumbColor !== undefined && s.knobColor(options.thumbColor),
			options.thumbBorderColor !== undefined &&
				s.knobEdge(options.thumbBorderColor),
		] as StyleXStyles[],
		value: (track
			? [s.display]
			: pips
				? [s.text, s.tabular, s.pushEnd, s.alignEnd, ...rowText]
				: [s.scrubberValue, ...rowText]) as StyleXStyles[],
		label: (track
			? [s.muted]
			: pips
				? [s.text, s.rowText]
				: [s.scrubberLabel, s.rowText]) as StyleXStyles[],
		valueReserve: [s.cell, s.ghost] as StyleXStyles[],
		valueCell: [s.cell, s.nowrap] as StyleXStyles[],
		valueEdit: [s.editable] as StyleXStyles[],
		separator: [s.separator] as StyleXStyles[],
		editor: [s.editGrid] as StyleXStyles[],
		editorRow: [s.cell, s.editRow] as StyleXStyles[],
		editorInput: [s.input] as StyleXStyles[],
		area: [
			s.area,
			vertical
				? s.areaVertical
				: inline
					? s.areaInline
					: position === 'tooltip'
						? s.areaTooltip
						: s.areaBlock,
		] as StyleXStyles[],
		control: [track ? s.control : s.controlRow] as StyleXStyles[],
		rail: [track ? s.pill : s.row] as StyleXStyles[],
		preview: [s.preview, !track && s.previewRow] as StyleXStyles[],
		tip: [s.tip, track ? s.tipHover : s.tipRow] as StyleXStyles[],
		tipInner: [s.tipInner, s.tipInnerHover] as StyleXStyles[],
		bubble: [s.bubble] as StyleXStyles[],
		thumbTip: [s.tip, s.tipThumb] as StyleXStyles[],
		thumbTipInner: [s.tipInner, s.tipInnerThumb] as StyleXStyles[],
		steps: [track ? s.dots : s.pips] as StyleXStyles[],
		stepCell: (track
			? [s.dotCell, vertical ? s.dotVertical : s.dotHorizontal]
			: [s.pipCell]) as StyleXStyles[],
		step: (track
			? [s.dot, options.range && s.dotRange]
			: [s.pip]) as StyleXStyles[],
		occluders: [s.textLayer, s.occluderLayer] as StyleXStyles[],
		occluder: [s.occluder] as StyleXStyles[],
		occluderValue: [s.occluder, s.tabular, s.pushEnd, chars] as StyleXStyles[],
		track: [track ? s.track : s.trackRow] as StyleXStyles[],
		fill: (track
			? [
					s.fill,
					options.range ? s.fillRange : s.fillSingle,
					options.highContrast && s.fillHigh,
				]
			: [s.fillRow, pips ? s.fillPips : s.fillScrubber]) as StyleXStyles[],
		thumb: (track
			? [s.thumb]
			: [
					s.line,
					pips ? s.linePips : s.lineScrubber,
					options.highContrast && s.lineHigh,
				]) as StyleXStyles[],
		labels: (pips
			? [s.textLayer, s.labelLayer]
			: [s.scrubberLayer]) as StyleXStyles[],
		spacer: [s.spacer] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type SliderPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Slider look as part functions, one per element of the structures above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const sl = sliderStyle({ fraction: { first: 0.4, last: 0.4 } }); <Slider
 * {...sl.root()}><div {...sl.area()}><SliderControl {...sl.control()}><div
 * aria-hidden="true" {...sl.rail()} /><SliderTrack {...sl.track()}>
 * <SliderIndicator {...sl.fill()} /><SliderThumb {...sl.thumb()} />…`
 *
 * The hover preview and the track press's spring are `createSliderPointer()`
 * (`@celados/glaze/motion/slider`); the rest is CSS.
 */
export function sliderStyle(
	options?: SliderStyleOptions,
): Record<SliderPart, SliderPartStyle> {
	const list = sliderStyleList(options)
	const bound = {} as Record<SliderPart, SliderPartStyle>
	for (const part of Object.keys(list) as SliderPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
