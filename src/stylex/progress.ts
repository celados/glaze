import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { progressStyles as s } from '../styles/progress.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/progress`: the Fluid Functionalism Progress look (the
// capsule and the ring), one function per part. The raw styles are
// src/styles/progress.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Progress {...root()} value={40}>          UI SDK's root, the `progressbar`
//     <ProgressLabel {...label()}>Upload</ProgressLabel>
//     <ProgressTrack {...track()}>             the capsule
//       <ProgressIndicator {...indicator()} /> the fill
//     </ProgressTrack>
//     <ProgressValue {...value()} />
//   </Progress>
//   <span aria-live="polite" {...status()}>    optional: a visually hidden
//                                              live node beside the root
//
// The ring takes the capsule's place:
//
//   <ProgressTrack {...circle()}>              the box (the Spinner's)
//     <svg aria-hidden="true" {...circleSvg()}>
//       <circle {...circleTrack()} />
//       <ProgressIndicator {...circleArc()}
//         render={(part) => <circle {...part} pathLength={100} />} />
//     </svg>
//   </ProgressTrack>
//
// - States are UI SDK's: `data-indeterminate` on every part and the root's
//   `--progress-value` (inherited), which the fill slides to on the `moderate`
//   spring. While indeterminate a pill sweeps the capsule and the arc travels
//   and breathes; reduced motion, both pulse.
// - The arc cannot read `--progress-value` (an SVG percentage is of the
//   viewport's diagonal): pass the value as `percent` (UI SDK's
//   `state.percent`). Its `pathLength` must be 100.
// - UI SDK's indicator writes an inline `width`; the capsule's fill is held at
//   the track's width and slid by a transform. A first value lands on a new
//   element at once (an element's first style never transitions); the
//   pre-bound `ProgressIndicator` renders the fill anew when the progress turns
//   indeterminate or gets a value.

/** Which way the capsule runs. */
export type ProgressOrientation = 'horizontal' | 'vertical'

export type ProgressStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
	/** Lays the label, ring and value out in a row (a circular progress). */
	inline?: boolean
	/** `vertical` stands the capsule up between the label and the value. */
	orientation?: ProgressOrientation
	/** The ring's box in px; omitted, the density theme's control height. */
	circleSize?: number
	/** The ring's thickness in px; omitted, 3. */
	circleThickness?: number
	/**
	 * The ring's arc: the value from 0 to 100 (UI SDK's `state.percent`), `null`
	 * while indeterminate.
	 */
	percent?: number | null
}

type ProgressPart =
	| 'root'
	| 'label'
	| 'value'
	| 'track'
	| 'indicator'
	| 'status'
	| 'circle'
	| 'circleSvg'
	| 'circleTrack'
	| 'circleArc'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`progressStyleList(options).track`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function progressStyleList(
	options: ProgressStyleOptions = {},
): Record<ProgressPart, StyleXStyles[]> {
	const vertical = options.orientation === 'vertical'
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
			vertical && s.rootVertical,
			options.inline && s.rootInline,
		] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
		value: [s.value] as StyleXStyles[],
		track: [s.track, vertical && s.trackVertical] as StyleXStyles[],
		indicator: [s.indicator, vertical && s.indicatorVertical] as StyleXStyles[],
		status: [s.status] as StyleXStyles[],
		circle: [
			s.circle,
			options.circleSize !== undefined && s.sized(options.circleSize),
			options.circleThickness !== undefined &&
				s.thickness(options.circleThickness),
		] as StyleXStyles[],
		circleSvg: [s.svg] as StyleXStyles[],
		circleTrack: [s.ring, s.ringTrack] as StyleXStyles[],
		circleArc: [
			s.ring,
			s.arc,
			s.arcValue(options.percent ?? 0),
			// An empty ring shows no arc; an unknown amount keeps its sweep.
			options.percent === 0 && s.arcEmpty,
		] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ProgressPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Progress look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const p = progressStyle(); <Progress {...p.root()} value={40}><ProgressLabel
 * {...p.label()}>Upload</ProgressLabel><ProgressTrack {...p.track()}>
 * <ProgressIndicator {...p.indicator()} /></ProgressTrack><ProgressValue
 * {...p.value()} /></Progress>`
 *
 * The fill's slide, the sweeps and the ring are CSS; no motion function is
 * needed.
 */
export function progressStyle(
	options?: ProgressStyleOptions,
): Record<ProgressPart, ProgressPartStyle> {
	const list = progressStyleList(options)
	const bound = {} as Record<ProgressPart, ProgressPartStyle>
	for (const part of Object.keys(list) as ProgressPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
