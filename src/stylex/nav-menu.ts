import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg, StyleProps } from './compose'

import { navMenuStyles as s } from '../styles/nav-menu.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/nav-menu`: the Fluid Functionalism NavMenu and NavItem
// look, one function per part. The raw styles are
// src/styles/nav-menu.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <nav {...nav()}>                          positioned: the motion's layers
//                                             (highlight, active, ring) sit in it
//     <a data-nav-index="0" {...item()}>      one link per row, above the layers
//       <Icon {...icon()} />                  optional
//       <span {...labelBox()}>                one grid cell, two copies:
//         <span aria-hidden {...ghost()}>Docs</span>   the bold sizer
//         <span {...label()}>Docs<span {...dot()} /></span>
//       </span>
//     </a>
//   </nav>
//
// - The lit and current states are options (`lit`, `current`): the motion
//   (`attachFluidNavMenu` in `@celados/glaze/motion/nav-menu`) reports the lit
//   link, and the app knows its route (`aria-current="page"` on the link).
// - `highlight`, `active` and `ring` are classes for the motion's options, not
//   elements you render.

export type NavMenuStyleOptions = {
	/** The link is under the highlight (hover or keyboard focus) or current. */
	lit?: boolean
	/** The link is the current route: a bold label. */
	current?: boolean
	/** CSS color of the status dot; omitted, blue. */
	dotColor?: string
}

type NavMenuPart =
	| 'nav'
	| 'highlight'
	| 'active'
	| 'ring'
	| 'item'
	| 'icon'
	| 'labelBox'
	| 'ghost'
	| 'label'
	| 'dot'

/** The ordered StyleX styles of each part. */
export function navMenuStyleList(
	options: NavMenuStyleOptions = {},
): Record<NavMenuPart, StyleXStyles[]> {
	return {
		nav: [s.nav] as StyleXStyles[],
		highlight: [s.highlight] as StyleXStyles[],
		active: [s.active] as StyleXStyles[],
		ring: [s.ring] as StyleXStyles[],
		item: [s.item] as StyleXStyles[],
		icon: [s.icon, options.lit ? s.iconLit : null] as StyleXStyles[],
		labelBox: [s.labelBox] as StyleXStyles[],
		ghost: [s.labelCell, s.ghost] as StyleXStyles[],
		label: [
			s.labelCell,
			s.label,
			options.lit ? s.labelLit : null,
			options.current ? s.labelBold : null,
		] as StyleXStyles[],
		dot: [
			s.dot,
			options.dotColor ? s.dotTint(options.dotColor) : null,
		] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type NavMenuPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The NavMenu look as part functions, one per element of the structure above:
 * `const n = navMenuStyle({ lit, current }); <a {...n.item()}><span
 * {...n.labelBox()}>…</span></a>`.
 */
export function navMenuStyle(
	options?: NavMenuStyleOptions,
): Record<NavMenuPart, NavMenuPartStyle> {
	const list = navMenuStyleList(options)
	const bind =
		(part: NavMenuPart): NavMenuPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		nav: bind('nav'),
		highlight: bind('highlight'),
		active: bind('active'),
		ring: bind('ring'),
		item: bind('item'),
		icon: bind('icon'),
		labelBox: bind('labelBox'),
		ghost: bind('ghost'),
		label: bind('label'),
		dot: bind('dot'),
	}
}
