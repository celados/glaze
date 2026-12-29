import type { StyleXStyles } from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'

import { colorStyles } from '../styles/color'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { navLinksStyles as s } from '../styles/nav-links.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/nav-links`: Tabs' `underline` look for a row (or
// vertical column) of page links (`<nav>` + `<a>` with `aria-current="page"`).
// Style only: there is no UI SDK part and no Glaze component, because links
// are navigation (not tabs) and each link is the app's own `<a>` or router
// link. The raw styles are src/styles/nav-links.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <nav aria-label="Pages" {...n.list()}>
//     <a href="/a" aria-current="page" {...n.link()}>Overview</a>
//     <a href="/b" {...n.link()}>Pages</a>
//     <a href="/c" {...n.link()}>Settings</a>
//   </nav>
//
// Optional icon and zero-shift label stack (reserves the semibold width so
// neighbours never move when the current route changes):
//
//   <a href="/a" aria-current="page" {...n.link()}>
//     <span aria-hidden="true" {...n.icon()}><Icon {...n.glyph()} /></span>
//     <span {...n.label()}>
//       <span aria-hidden="true" {...n.labelReserve()}>Overview</span>
//       <span {...n.labelText()}>Overview</span>
//     </span>
//   </a>
//
// - The current link is marked natively with `aria-current="page"`, which
//   draws the 2px underline bar (inline-start edge when `orientation:
//   'vertical'`). A disabled link takes `aria-disabled="true"`.
// - The sliding hover pill is one surface between links: attach
//   `attachFluidHover` (`@celados/glaze/motion/fluid-hover`) to the `<nav>`
//   with `rows: 'a'`, `axis: 'x'` (or `'y'` when vertical), `highlight:
//   n.highlight()`, and `isItemDisabled: (a) =>
//   a.getAttribute('aria-current') === 'page'`.

export type NavLinksOrientation = 'horizontal' | 'vertical'

export type NavLinksStyleOptions = {
	/**
	 * `'horizontal'` (the default): a row of links over a bottom hairline.
	 * `'vertical'`: a column with the hairline and active bar on the inline-start
	 * edge.
	 */
	orientation?: NavLinksOrientation
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent for the active bar: a status (`'danger'`, `'success'`,
	 * `'warning'`, `'info'`), `'gray'` (ink) or an imported brand bundle.
	 * Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the active bar. */
	highContrast?: boolean
}

type NavLinksPart =
	| 'list'
	| 'link'
	| 'icon'
	| 'glyph'
	| 'label'
	| 'labelReserve'
	| 'labelText'
	| 'highlight'

/**
 * The ordered StyleX styles of each part, for composing two looks on one
 * element (`navLinksStyleList(options).link`). `navLinks()` is these lists
 * through `stylex.props`, the app's styles last.
 */
export function navLinksStyleList(
	options: NavLinksStyleOptions = {},
): Record<NavLinksPart, StyleXStyles[]> {
	const vertical = options.orientation === 'vertical'
	return {
		list: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.list,
			vertical ? s.listVertical : fade.fadeX,
			!vertical && s.fadeSize,
		] as StyleXStyles[],
		link: [touch.cell, s.link, vertical && s.linkVertical] as StyleXStyles[],
		icon: [s.icon] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		label: [s.labelCell] as StyleXStyles[],
		labelReserve: [s.stack, s.trim, s.ghost] as StyleXStyles[],
		labelText: [s.stack, s.trim, s.label] as StyleXStyles[],
		highlight: [
			fluidHoverStyles.highlight,
			s.highlight,
			vertical && s.highlightVertical,
		] as StyleXStyles[],
	}
}

/**
 * The underline-tabs look for a row (or column) of page links, as part
 * functions. Each part returns `{ class, style }` to spread on the app's own
 * `<nav>` and `<a>` (or router `<A>`); extra StyleX styles compose last and
 * win conflicts:
 *
 * `const n = navLinks(); <nav aria-label="Pages" {...n.list()}><a href="/a"
 * aria-current="page" {...n.link()}>Overview</a><a href="/b"
 * {...n.link()}>Pages</a></nav>`
 */
export const navLinks = (options?: NavLinksStyleOptions) =>
	bindStyleList(navLinksStyleList(options))
