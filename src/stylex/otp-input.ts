import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { otpInputStyles as s, otpMarker } from '../styles/otp-input.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/otp-input`: the OTP Input look, one function per
// part, over UI SDK's OTP input (`@celados/glaze/primitives/otp-input`). The
// raw styles are src/styles/otp-input.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <OTPInput {...root()}>                       UI SDK's root; it lays its
//     <OTPInputGroup {...group()}>               native input over the slots
//       <OTPInputSlot index={0} {...slot()}>     (`aria-hidden` boxes)
//         {char} or <span {...caret()} />        the caret while
//       </OTPInputSlot>                          `hasFakeCaret`
//       …
//     </OTPInputGroup>
//     <OTPInputSeparator {...separator()}><svg {...separatorIcon()} /></…>
//     <OTPInputGroup {...group()}>…</OTPInputGroup>
//   </OTPInput>
//
// - `root` carries the OTP marker: the slots take the danger ring while UI
//   SDK's input, the root's direct child, has `aria-invalid="true"` (a Field
//   shows as invalid).
// - States are UI SDK's: `data-active` (the slot typing goes to, while
//   focused) rings a slot; `data-disabled` dims the root.

export type OTPInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type OTPInputPart =
	| 'root'
	| 'group'
	| 'slot'
	| 'caret'
	| 'separator'
	| 'separatorIcon'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function otpInputStyleList(
	options: OTPInputStyleOptions = {},
): Record<OTPInputPart, StyleXStyles[]> {
	return {
		root: [
			otpMarker,
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		group: [s.group],
		slot: [s.slot] as StyleXStyles[],
		caret: [s.caret],
		separator: [s.separator],
		separatorIcon: [s.separatorIcon],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type OTPInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The OTP Input look as part functions, one per element of the structure above:
 * `const o = otpInputStyle(); <OTPInput {...o.root()}><OTPInputGroup
 * {...o.group()}><OTPInputSlot index={0} {...o.slot()} />…`
 */
export function otpInputStyle(
	options?: OTPInputStyleOptions,
): Record<OTPInputPart, OTPInputPartStyle> {
	const list = otpInputStyleList(options)
	const parts = {} as Record<OTPInputPart, OTPInputPartStyle>
	for (const part of Object.keys(list) as OTPInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
