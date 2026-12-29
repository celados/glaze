import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { numberInputStyles as s } from '../styles/number-input.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { controlFrameStyleList } from './control-frame'

// `@celados/glaze/stylex/number-input`: the Number Input look, one function
// per part, over UI SDK's number input (`@celados/glaze/primitives/number-input`)
// and the control frame (`@celados/glaze/primitives/control-frame`). The raw
// styles are src/styles/number-input.stylex.ts and the frame's.
//
// The structure the selectors assume (the contract):
//
//   <NumberInput {...root()}>                       UI SDK's root, a column
//     <NumberInputScrubArea {...scrubArea()}>       optional: a handle (the
//       <FieldLabel />                              field's label) to drag
//       <NumberInputScrubAreaCursor {...scrubCursor()}>
//         <svg {...scrubCursorIcon()} />            shown while the pointer is
//       </NumberInputScrubAreaCursor>               locked (UI SDK puts it in
//     </NumberInputScrubArea>                       the body)
//     <NumberInputGroup render={(p) => <ControlFrame {...p} />} {...group()}>
//       <NumberInputControl {...control()} data-frame-control />
//       <FrameTick {...tick()} path={tickPath()} />
//       <NumberInputDecrement {...decrement()}><svg {...stepIcon()} /></…>
//       <NumberInputIncrement {...increment()}><svg {...stepIcon()} /></…>
//     </NumberInputGroup>
//   </NumberInput>
//
// - The group is the control frame's box (`stylex/control-frame`): it reads
//   the input, its direct child marked `data-frame-control` (focus ring,
//   invalid ring, disabled, the pressed fill while UI SDK's `data-scrubbing`
//   is on the input).
// - The step buttons are the frame's actions, side by side at its trailing
//   end (− then +); UI SDK disables one at its bound (`data-disabled`,
//   `disabled`), which dims it. Their hover is one fill gliding between them:
//   `attachFluidHover(group, { rows: '[data-slot="number-input-decrement"],
//   [data-slot="number-input-increment"]', axis: 'x', highlight: highlight() })`
//   from `@celados/glaze/motion/fluid-hover` (the group is positioned).
// - States are UI SDK's: `data-disabled`, `data-readonly`, `data-orientation`
//   and `data-scrubbing` on every part.

export type NumberInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the control's frame is drawn: `'bordered'` (the default),
	 * `'borderless'`, or `'underline'` (editorial bottom rule only).
	 */
	variant?: ControlVariant
	/** The scrub cursor points up and down (a vertical scrub area). */
	vertical?: boolean
}

type NumberInputPart =
	| 'root'
	| 'group'
	| 'control'
	| 'suffix'
	| 'decrement'
	| 'increment'
	| 'highlight'
	| 'stepIcon'
	| 'scrubArea'
	| 'scrubCursor'
	| 'scrubCursorIcon'
	| 'tick'
	| 'tickPath'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function numberInputStyleList(
	options: NumberInputStyleOptions = {},
): Record<NumberInputPart, StyleXStyles[]> {
	const frame = controlFrameStyleList({ variant: options.variant })
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		group: [...frame.frame, s.group],
		control: [...frame.control, s.control],
		suffix: frame.suffix,
		decrement: [...frame.action, s.step, s.stepFirst],
		increment: [
			...frame.action,
			s.step,
			s.stepLast,
			options.variant === 'underline' ? s.stepLastFlush : null,
		] as StyleXStyles[],
		highlight: [fluidHoverStyles.highlight, s.highlight],
		stepIcon: frame.actionIcon,
		scrubArea: [s.scrubArea],
		scrubCursor: [s.scrubCursor],
		scrubCursorIcon: [
			s.scrubCursorIcon,
			options.vertical ? s.scrubCursorIconVertical : null,
		] as StyleXStyles[],
		tick: frame.tick,
		tickPath: frame.tickPath,
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type NumberInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Number Input look as part functions, one per element of the structure
 * above: `const n = numberInputStyle(); <NumberInputGroup render={(p) =>
 * <ControlFrame {...p} />} {...n.group()}>…`
 */
export function numberInputStyle(
	options?: NumberInputStyleOptions,
): Record<NumberInputPart, NumberInputPartStyle> {
	const list = numberInputStyleList(options)
	const parts = {} as Record<NumberInputPart, NumberInputPartStyle>
	for (const part of Object.keys(list) as NumberInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
