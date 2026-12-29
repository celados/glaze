import type { StyleXStyles } from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'

import { breadcrumbStyles as s } from '../styles/breadcrumb.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/breadcrumb`: the Fluid Functionalism breadcrumb look,
// one function per part, for a trail of the app's own links. Style only: there
// is no UI SDK part and no Glaze component, because each crumb is the app's
// router link. The raw styles are src/styles/breadcrumb.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <nav aria-label="Breadcrumb" {...root()}>
//     <ol {...list()}>
//       <li {...item()}>
//         <Link href="/" {...link()}>                  a link or a menu button
//           <IconHome aria-hidden="true" {...icon()} />
//           <span {...label()}>Home</span>
//           <IconChevronRight aria-hidden="true" {...separator()} />
//         </Link>
//       </li>
//       <li {...item()}>
//         <span aria-current="page" {...page()}>         the current page
//           <span {...label()}>Settings</span>
//           <IconChevronRight aria-hidden="true" {...separator()} />
//         </span>
//       </li>
//     </ol>
//   </nav>
//
// - The separator sits inside each crumb, last; the last `<li>` hides it, so
//   every crumb can carry one.
// - A crumb that opens a menu is a `<button aria-haspopup="menu">` with
//   `link()`: its chevron turns down while hovered, focused, or open
//   (`aria-expanded="true"`). The collapsed middle of a long trail is such a
//   button around `<span {...ellipsis()}>`, named by its `aria-label`
//   ("Show 3 hidden steps").
// - The hover is one surface sliding between the crumbs: on the `<ol>`,
//   `ref={motion((el) => attachFluidHover(el, { rows: 'li > :is(a, button)',
//   axis: 'x', highlight: b.highlight() }))}` (`@celados/glaze/motion`,
//   `@celados/glaze/motion/fluid-hover`).
// - Names cut with an ellipsis: links at 12rem (10rem compact), the current
//   page wherever the row runs out. Show a cut name in full with a Tooltip.

export type BreadcrumbStyleOptions = {
	/**
	 * Pins one density step (28px crumbs, compact 24px); omitted, the region's
	 * size theme.
	 */
	size?: SizeName
}

type BreadcrumbPart =
	| 'root'
	| 'list'
	| 'item'
	| 'link'
	| 'page'
	| 'label'
	| 'icon'
	| 'separator'
	| 'ellipsis'
	| 'highlight'

/**
 * The ordered StyleX styles of each part, for composing two looks on one
 * element (`breadcrumbStyleList(options).link`). `breadcrumb()` is these lists
 * through `stylex.props`, the app's styles last.
 */
export function breadcrumbStyleList(
	options: BreadcrumbStyleOptions = {},
): Record<BreadcrumbPart, StyleXStyles[]> {
	const compact = options.size === 'compact'
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		list: [s.list] as StyleXStyles[],
		item: [s.item] as StyleXStyles[],
		link: [s.crumb, s.link, compact && s.linkCompact] as StyleXStyles[],
		page: [s.crumb, s.page] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
		icon: [s.icon] as StyleXStyles[],
		separator: [s.separator] as StyleXStyles[],
		ellipsis: [s.ellipsis] as StyleXStyles[],
		highlight: [fluidHoverStyles.highlight, s.highlight] as StyleXStyles[],
	}
}

/**
 * The breadcrumb look as part functions, one per element of the structure
 * above. Each part returns `{ class, style }` to spread on the app's element;
 * extra StyleX styles (or a `stylex.createTheme` theme) compose after the
 * part's own and win conflicts:
 *
 * `const b = breadcrumb(); <nav aria-label="Breadcrumb" {...b.root()}><ol
 * {...b.list()}><li {...b.item()}><A href="/"
 * {...b.link()}>…</A></li>…</ol></nav>`
 */
export const breadcrumb = (options?: BreadcrumbStyleOptions) =>
	bindStyleList(breadcrumbStyleList(options))
