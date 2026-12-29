import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { switchMarker, switchStyles as s } from '../styles/switch.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { toSolid } from './compose'

// `@celados/glaze/stylex/switch`: the Fluid Functionalism Switch look, one
// function per part. The raw styles are src/styles/switch.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <label {...row()}>                      the frame: hovered and pressed
//     <Switch.Root {...track()}>            UI SDK's `<button role="switch">`,
//                                           `data-slot="switch"`, a direct
//                                           child of the row
//       <Switch.Thumb {...thumb()} />       `data-slot="switch-thumb"`
//     </Switch.Root>
//     <span {...label()}>Wi-Fi</span>       a later sibling of the track
//   </label>
//
// - States are UI SDK's attributes on the track: `data-checked`,
//   `data-disabled`, `data-readonly`.
// - `row` and `track` carry the switch marker: the thumb grows on `:hover` /
//   `:active` of either (`when.ancestor`), the track darkens on the row's hover,
//   and the label brightens after a checked track (`when.siblingBefore`).
// - The row reads its track with `:has(> [data-slot="switch"][data-disabled])`
//   and `[data-readonly]`: the track must be its direct child.
// - Without a row, pass `bare: true` and use `track` and `thumb` only: the track
//   is then the frame and takes the theme, the touch area and the disabled
//   look itself. Name it with `aria-label` or an outside label.
// - The drag (`createSwitchDrag` in `@celados/glaze/motion/switch`) goes on the
//   frame: the row, or the bare track.

export type SwitchStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
	/**
	 * The track stands alone, without a `row`: it takes the theme, the touch area
	 * and the disabled look.
	 */
	bare?: boolean
}

type SwitchPart = 'row' | 'track' | 'thumb' | 'label'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`switchStyleList(options).track`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function switchStyleList(
	options: SwitchStyleOptions = {},
): Record<SwitchPart, StyleXStyles[]> {
	const frame = [
		switchMarker,
		options.size ? sizeThemes[options.size] : null,
		...colorStyles(options.color, options.highContrast),
		touch.target,
	]
	return {
		row: [...frame, s.row] as StyleXStyles[],
		track: (options.bare
			? [...frame, s.track, s.bare]
			: [switchMarker, s.track]) as StyleXStyles[],
		thumb: [s.thumb] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type SwitchPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism Switch look as part functions, one per element of the
 * structure above. Options apply to every part; each part takes extra StyleX
 * styles (or a `stylex.createTheme` theme), which compose after its own and win
 * conflicts:
 *
 * `const sw = switchStyle({ color: 'danger' }); <label {...sw.row()}><Switch
 * {...sw.track()}><SwitchThumb {...sw.thumb()} /></Switch><span
 * {...sw.label()}>Wi-Fi</span></label>`
 *
 * The thumb's travel, hover stretch and press squash are CSS; the drag is
 * `createSwitchDrag()` on the row.
 */
export function switchStyle(
	options?: SwitchStyleOptions,
): Record<SwitchPart, SwitchPartStyle> {
	const list = switchStyleList(options)
	const bind =
		(part: SwitchPart): SwitchPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		row: bind('row'),
		track: bind('track'),
		thumb: bind('thumb'),
		label: bind('label'),
	}
}
