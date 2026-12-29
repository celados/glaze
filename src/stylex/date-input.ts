import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { dateInputStyles as s } from '../styles/date-input.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { controlFrameStyleList } from './control-frame'

// `@celados/glaze/stylex/date-input`: the Date Input look, one function per
// part, over UI SDK's date input (`@celados/glaze/primitives/date-input`).
// The raw styles are src/styles/date-input.stylex.ts (shared by Date Input
// and Time Input) and the control frame's.
//
// The structure the selectors assume (the contract):
//
//   <DateInput {...root()}>                  UI SDK's root (`role="group"`):
//     <DateInputSegment {...segment()} />    the box, in the control frame's
//     <DateInputSegment {...segment()} />    group mode; a segment per unit
//     …                                    and the text between them
//     <FrameTick {...tick()} path={tickPath()} />
//   </DateInput>
//
// - The root is the control frame's box in its group mode: it reads its own
//   `data-invalid` / `aria-invalid` (out of range, or an invalid Field),
//   `data-disabled`, and `:focus-visible` inside it.
// - States are UI SDK's: `data-type` (`literal` between segments),
//   `data-empty`, `data-disabled`, `data-readonly` on the segments.

export type DateInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the control's frame is drawn: `'bordered'` (the default),
	 * `'borderless'`, or `'underline'` (editorial bottom rule only).
	 */
	variant?: ControlVariant
}

type DateInputPart = 'root' | 'segment' | 'tick' | 'tickPath'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function dateInputStyleList(
	options: DateInputStyleOptions = {},
): Record<DateInputPart, StyleXStyles[]> {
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
export type DateInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Date Input look as part functions, one per element of the structure
 * above: `const d = dateInputStyle(); <DateInput {...d.root()}>{(state) => <For
 * each={state.segments} keyed={(s) => s.key}>{(segment) => <DateInputSegment
 * segment={segment()} {...d.segment()} />}</For>}</DateInput>`
 */
export function dateInputStyle(
	options?: DateInputStyleOptions,
): Record<DateInputPart, DateInputPartStyle> {
	const list = dateInputStyleList(options)
	const parts = {} as Record<DateInputPart, DateInputPartStyle>
	for (const part of Object.keys(list) as DateInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
