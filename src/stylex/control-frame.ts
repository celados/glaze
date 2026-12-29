import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg, StyleProps } from './compose'

import {
	controlFrameStyles as s,
	frameMarker,
} from '../styles/control-frame.stylex'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/control-frame`: the Fluid Functionalism field box
// that every control inside a Field draws, one function per part. The behavior
// is `@celados/glaze/primitives/control-frame`; the raw styles are
// src/styles/control-frame.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <ControlFrame {...frame()}>              the box: a `<span>`
//     <Icon {...icon()} />                   a leading glyph
//     <input {...control()} data-frame-control />
//                                            the one direct child whose state
//                                            the box draws
//     <span {...suffix()}>.acme.com</span>   muted text after the value
//     <Icon {...trailingIcon()} />          a trailing glyph (the icon's look too)
//     <FrameTick {...tick()} path={tickPath()} />
//     <FrameAction {...action()}><Icon {...actionIcon()} /></FrameAction>
//   </ControlFrame>
//
// - The box reads its control through `:has(> [data-frame-control]...)`:
//   `:focus-visible` (the neutral border), `:disabled` / `[data-disabled]` (half
//   opacity, no hover fill), `[data-invalid]` / `[aria-invalid="true"]` (the
//   danger border) and `[aria-expanded="true"]` (no hover fill while a popup is
//   open). The control must be its direct child and carry
//   `data-frame-control`; nothing here names a component's slot.
// - The glyphs, the suffix and the action wake with the box: `frame` carries
//   the frame marker, read through `stylex.when.ancestor`. A textarea control
//   keeps its own 3-10 line height and the glyphs sit on its first line.
// - The tick shows and the trailing glyph hides while a Field around the box
//   has `data-success` and no `data-invalid` (the field marker, set by
//   `stylex/field`'s `field` part).
// - `drawn: false`: the box draws nothing (`display: contents`) and `control`
//   is a native control that is its own box (focus, hover, invalid and disabled
//   read from its own pseudo-classes). The same elements serve both, so a box
//   appearing while the control has focus keeps that focus.
// - `flush`: the control fills the box and takes every press (a Select
//   trigger): the box has no inset of its own.
// - `group`: the box is itself the control, a group of inputs (UI SDK's date
//   input root and its segments): it reads its own `[data-invalid]` /
//   `[data-disabled]` and an input inside with `:focus-visible`; no
//   `data-frame-control` child.
// - A box whose control carries `data-scrubbing` (a number input's drag)
//   takes the pressed fill.

/**
 * How a control's frame is drawn: `'bordered'` (the default, 1px border all
 * around), `'borderless'` (no resting border; shows hairline on hover and
 * focus), or `'underline'` (editorial 1px bottom rule only; focus /
 * `:focus-within` darkens the rule).
 */
export type ControlVariant = 'bordered' | 'borderless' | 'underline'

export type ControlFrameStyleOptions = {
	/**
	 * Whether the frame is the box (the default). `false`: the frame is `display:
	 * contents` and `control` draws its own box.
	 */
	drawn?: boolean
	/** The control fills the box and carries its inset (a Select trigger). */
	flush?: boolean
	/**
	 * The frame's element is itself the control, a group of inputs (a date
	 * input's segments): it reads its own state and the focus inside it.
	 */
	group?: boolean
	/**
	 * How the control's frame is drawn: `'bordered'` (the default, FF's 1px
	 * rounded box), `'borderless'` (invisible border at rest; hairline on hover
	 * and focus), or `'underline'` (1px bottom rule only that darkens on focus /
	 * `:focus-within`, for editorial forms).
	 */
	variant?: ControlVariant
}

type ControlFramePart =
	| 'frame'
	| 'control'
	| 'icon'
	| 'trailingIcon'
	| 'suffix'
	| 'action'
	| 'actionIcon'
	| 'tick'
	| 'tickPath'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`controlFrameStyleList().action` beside a button's list). The style
 * functions are these lists through `stylex.props`, the app's styles last.
 */
export function controlFrameStyleList(
	options: ControlFrameStyleOptions = {},
): Record<ControlFramePart, StyleXStyles[]> {
	const drawn = options.drawn !== false
	const variant = options.variant ?? 'bordered'
	return {
		frame: ordered(
			frameMarker,
			drawn ? s.box : s.contents,
			drawn && options.flush ? s.flush : null,
			drawn && options.group ? s.group : null,
			drawn && !options.group && variant === 'borderless'
				? s.boxBorderless
				: null,
			drawn && !options.group && variant === 'underline'
				? s.boxUnderline
				: null,
			drawn && options.group && variant === 'borderless'
				? s.groupBorderless
				: null,
			drawn && options.group && variant === 'underline'
				? s.groupUnderline
				: null,
		),
		control: ordered(
			drawn ? s.bare : s.self,
			!drawn && variant === 'borderless' ? s.selfBorderless : null,
			!drawn && variant === 'underline' ? s.selfUnderline : null,
		),
		icon: ordered(s.icon),
		trailingIcon: ordered(s.icon, s.trailingIcon),
		suffix: ordered(s.suffix),
		action: ordered(s.action),
		actionIcon: ordered(s.actionIcon),
		tick: ordered(s.tick),
		tickPath: ordered(s.tickPath),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ControlFramePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The control frame's look as part functions, one per element of the structure
 * above. Each part takes extra StyleX styles (or a `stylex.createTheme` theme),
 * which compose after its own and win conflicts:
 *
 * `const cf = controlFrameStyle(); <ControlFrame {...cf.frame()}><input
 * {...cf.control()} data-frame-control /><FrameTick {...cf.tick()}
 * path={cf.tickPath()} /></ControlFrame>`
 */
export function controlFrameStyle(
	options?: ControlFrameStyleOptions,
): Record<ControlFramePart, ControlFramePartStyle> {
	const list = controlFrameStyleList(options)
	const bind =
		(part: ControlFramePart): ControlFramePartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		frame: bind('frame'),
		control: bind('control'),
		icon: bind('icon'),
		trailingIcon: bind('trailingIcon'),
		suffix: bind('suffix'),
		action: bind('action'),
		actionIcon: bind('actionIcon'),
		tick: bind('tick'),
		tickPath: bind('tickPath'),
	}
}
