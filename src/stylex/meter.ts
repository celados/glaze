import type { StyleXStyles } from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'

import { colorStyles } from '../styles/color'
import { meterStyles as s } from '../styles/meter.stylex'
import { sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/meter`: the Fluid Meter look (Progress's capsule), one
// function per part, on UI SDK's Meter (`@celados/glaze/primitives/meter`). The
// raw styles are src/styles/meter.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Meter {...root()} value={68}>             UI SDK's root, the `meter`: a
//     <MeterLabel {...label()}>Storage</MeterLabel>   grid, label and value
//     <MeterValue {...value()} />                     on one row,
//     <MeterTrack {...track()}>                       the capsule under them
//       <MeterIndicator {...indicator()} />    the fill
//     </MeterTrack>
//   </Meter>
//
// - The parts are the root's children, in any order: the grid places label,
//   value and track by column.
// - The reading is UI SDK's `--meter-value` (on the root, inherited), which
//   the fill slides to on the `moderate` spring; UI SDK's inline `width` on the
//   indicator is held at the track's width. An ancestor `dir="rtl"` slides it
//   from the right.

export type MeterStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The fill's accent: a status (`'danger'`, `'success'`, `'warning'`,
	 * `'info'`), `'gray'` (ink) or an imported brand bundle. Omitted, the
	 * region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the fill. */
	highContrast?: boolean
}

type MeterPart = 'root' | 'label' | 'value' | 'track' | 'indicator'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`meterStyleList(options).track`).
 */
export function meterStyleList(
	options: MeterStyleOptions = {},
): Record<MeterPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
		] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
		value: [s.value] as StyleXStyles[],
		track: [s.track] as StyleXStyles[],
		indicator: [s.indicator] as StyleXStyles[],
	}
}

/**
 * The Meter look as part functions, one per element of the structure above.
 * Options apply to every part (pass them to the root's call); each part takes
 * extra StyleX styles, which compose after its own and win conflicts:
 *
 * `const m = meterStyle(); <Meter {...m.root()} value={68}><MeterLabel
 * {...m.label()}>Storage</MeterLabel><MeterValue {...m.value()} /><MeterTrack
 * {...m.track()}><MeterIndicator {...m.indicator()} /></MeterTrack></Meter>`
 */
export const meterStyle = (options?: MeterStyleOptions) =>
	bindStyleList(meterStyleList(options))
