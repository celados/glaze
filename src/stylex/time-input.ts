import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { dateInputStyles as s } from '../styles/date-input.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { controlFrameStyleList } from './control-frame'

// `@celados/glaze/stylex/time-input`: the Time Input look, one function per
// part, over UI SDK's time input (`@celados/glaze/primitives/time-input`).
// The raw styles are src/styles/date-input.stylex.ts (shared by Date Input
// and Time Input) and the control frame's.
//
// The structure the selectors assume (the contract):
//
//   <TimeInput {...root()}>                  UI SDK's root (`role="group"`):
//     <TimeInputSegment {...segment()} />    the box, in the control frame's
//     <TimeInputSegment {...segment()} />    group mode; a segment per unit
//     …                                    and the text between them
//     <FrameTick {...tick()} path={tickPath()} />
//   </TimeInput>
//
// - The root is the control frame's box in its group mode: it reads its own
//   `data-invalid` / `aria-invalid` (out of range, or an invalid Field),
//   `data-disabled`, and `:focus-visible` inside it.
// - States are UI SDK's: `data-type` (`literal` between segments),
//   `data-empty`, `data-disabled`, `data-readonly` on the segments.

export type TimeInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the control's frame is drawn: `'bordered'` (the default),
	 * `'borderless'`, or `'underline'` (editorial bottom rule only).
	 */
	variant?: ControlVariant
}

type TimeInputPart = 'root' | 'segment' | 'tick' | 'tickPath'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function timeInputStyleList(
	options: TimeInputStyleOptions = {},
): Record<TimeInputPart, StyleXStyles[]> {
	const frame = controlFrameStyleList({ group: true, variant: options.variant })
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...frame.frame,
			s.root,
		] as StyleXStyles[],
		segment: [s.segment] as StyleXStyles[],
		tick: [...frame.tick, s.tick],
		tickPath: frame.tickPath,
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TimeInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Time Input look as part functions, one per element of the structure
 * above: `const d = timeInputStyle(); <TimeInput {...d.root()}>{(state) => <For
 * each={state.segments} keyed={(s) => s.key}>{(segment) => <TimeInputSegment
 * segment={segment()} {...d.segment()} />}</For>}</TimeInput>`
 */
export function timeInputStyle(
	options?: TimeInputStyleOptions,
): Record<TimeInputPart, TimeInputPartStyle> {
	const list = timeInputStyleList(options)
	const parts = {} as Record<TimeInputPart, TimeInputPartStyle>
	for (const part of Object.keys(list) as TimeInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
