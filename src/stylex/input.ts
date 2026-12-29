import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { ShapeName, SizeName } from '../styles/theme-names'
import type { StyleArg } from './compose'
import type { ControlVariant } from './control-frame'

import { controlFrameStyles as s } from '../styles/control-frame.stylex'
import { shapeThemes, sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `input()`: the ordered StyleX styles of one native text control. It is the
// control frame's `self` box (src/styles/control-frame.stylex.ts), the one a
// `FieldControl` without decorations wears, so an app's own input and a Glaze
// field are one look.

export type InputOptions = {
	/**
	 * Pins one density step; omitted, the region's size theme applies. A size
	 * theme passed among the extra styles still wins: extras compose last.
	 */
	size?: SizeName
	/**
	 * Pins the corners; omitted, the region's shape theme applies. A shape theme
	 * passed among the extra styles still wins: extras compose last.
	 */
	shape?: ShapeName
	/**
	 * Marks a `<textarea>`: it grows with its content from three lines to ten,
	 * then scrolls (a browser without `field-sizing` keeps the minimum height and
	 * scrolls), instead of the single-line control height. The contract follows
	 * the element (`:is(textarea)`), so a `<textarea>` gets it either way.
	 */
	multiline?: boolean
	/**
	 * How the control's frame is drawn: `'bordered'` (the default, FF's 1px
	 * rounded box), `'borderless'` (no border at rest; hairline on hover and
	 * focus), or `'underline'` (1px bottom rule only that darkens on focus, for
	 * editorial forms; works on `<input>`, `<textarea>` and native `<select>`).
	 */
	variant?: ControlVariant
}

/**
 * One extra argument of `input()`: a StyleX style, or a theme from
 * `stylex.createTheme(group, {...})`, whose class lands on the element so its
 * variables rescope that one control.
 */
export type InputStyle = StyleArg

/**
 * The ordered StyleX styles, for composing this look with another on one
 * element (`inputStyleList(options)`). `input()` is this list through
 * `stylex.props`.
 */
export function inputStyleList(
	options: InputOptions = {},
	extra: readonly InputStyle[] = [],
): StyleXStyles[] {
	return [
		options.size ? sizeThemes[options.size] : null,
		options.shape ? shapeThemes[options.shape] : null,
		s.self,
		options.variant === 'borderless' ? s.selfBorderless : null,
		options.variant === 'underline' ? s.selfUnderline : null,
		...extra,
	] as StyleXStyles[]
}

/**
 * The Glaze text-entry look as spreadable attributes (`class`, `style`) for a
 * native `<input>` or `<textarea>`: `<input type="text" {...input()} />`,
 * `<textarea {...input({ multiline: true })} />`. It is the control the Field
 * parts wear (the control frame's `self` box): FF's 1px border at rest, a hover
 * fill, a neutral foreground/40 border on focus (never the browser's outline)
 * that wins over the red border of `aria-invalid="true"`, dimmed when
 * `disabled`. Extra StyleX
 * styles compose after the recipe, so they win conflicts: `input({},
 * styles.narrow)`; a scoped `stylex.createTheme(...)` theme goes in the same
 * list. A later `class` / `className` replaces the recipe's, so compose styles
 * instead of overriding.
 *
 * The element owns its semantics: `type`, `name`, `aria-invalid`, `disabled`,
 * `readOnly` and an accessible name (`aria-label` or a `<label>`). Checkboxes,
 * ranges and hidden inputs are not text entry; leave them alone.
 */
export const input = (options?: InputOptions, ...styles: InputStyle[]) =>
	toSolid(stylex.props(inputStyleList(options, styles)))
