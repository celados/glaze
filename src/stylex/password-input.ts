import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { passwordInputStyles as s } from '../styles/password-input.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { controlFrameStyleList } from './control-frame'

// `@celados/glaze/stylex/password-input`: the Password Input look, one
// function per part, over UI SDK's password input
// (`@celados/glaze/primitives/password-input`) and the control frame
// (`@celados/glaze/primitives/control-frame`). The raw styles are
// src/styles/password-input.stylex.ts and the frame's.
//
// The structure the selectors assume (the contract):
//
//   <PasswordInput render={(p) => <ControlFrame {...p} />} {...root()}>
//     <PasswordInputControl {...control()} data-frame-control />
//     <FrameTick {...tick()} path={tickPath()} />
//     <PasswordInputToggle {...toggle()}>
//       <svg {...toggleIcon()} />           an eye, or an eye struck through
//     </PasswordInputToggle>                while `data-visible`
//   </PasswordInput>
//
// - The root is the control frame's box: it reads the input, its direct
//   child marked `data-frame-control` (focus ring, invalid ring, disabled).
// - The toggle is the frame's action: UI SDK's `aria-pressed` and
//   `data-visible` say whether the password shows.
// - States are UI SDK's: `data-visible`, `data-filled`, `data-disabled`,
//   `data-readonly`, `data-capslock` on every part.

export type PasswordInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the control's frame is drawn: `'bordered'` (the default),
	 * `'borderless'`, or `'underline'` (editorial bottom rule only).
	 */
	variant?: ControlVariant
}

type PasswordInputPart =
	| 'root'
	| 'control'
	| 'toggle'
	| 'toggleIcon'
	| 'tick'
	| 'tickPath'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function passwordInputStyleList(
	options: PasswordInputStyleOptions = {},
): Record<PasswordInputPart, StyleXStyles[]> {
	const frame = controlFrameStyleList({ variant: options.variant })
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...frame.frame,
		] as StyleXStyles[],
		control: [...frame.control, s.control] as StyleXStyles[],
		toggle: frame.action,
		toggleIcon: frame.actionIcon,
		tick: frame.tick,
		tickPath: frame.tickPath,
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type PasswordInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Password Input look as part functions, one per element of the structure
 * above: `const p = passwordInputStyle(); <PasswordInput render={(attrs) =>
 * <ControlFrame {...attrs} />} {...p.root()}>…`
 */
export function passwordInputStyle(
	options?: PasswordInputStyleOptions,
): Record<PasswordInputPart, PasswordInputPartStyle> {
	const list = passwordInputStyleList(options)
	const parts = {} as Record<PasswordInputPart, PasswordInputPartStyle>
	for (const part of Object.keys(list) as PasswordInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
