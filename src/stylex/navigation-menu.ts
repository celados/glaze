import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { surfaceScope } from '../styles/elevation.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { onPage } from '../styles/ground.stylex'
import { navigationMenuStyles as s } from '../styles/navigation-menu.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { toSolid } from './compose'

// `@celados/glaze/stylex/navigation-menu`: the NavigationMenu look, one
// function per part. The raw styles are src/styles/navigation-menu.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <NavigationMenu {...root()} aria-label="Main">     UI SDK's `<nav>`
//     <NavigationMenuList {...list()}>                  `<ul>`
//       <NavigationMenuItem {...item()} value="docs">   `<li>`
//         <NavigationMenuTrigger {...trigger()}>        `<button aria-expanded>`
//           Docs <IconChevronDown {...chevron()} />     the chevron turns while
//                                                       its trigger is `data-open`
//         </NavigationMenuTrigger>
//         <NavigationMenuContent {...content()}>        the panel (UI SDK
//                                                       measures and moves it)
//           <ScrollArea {...scroll()}>                  its only child
//             <ScrollAreaViewport {...scrollViewport()}>
//               <ScrollAreaContent {...body()}>         a grid of its
//                                                       links (or of a list)
//                 <ul {...links()}>                     optional
//                   <li><NavigationMenuLink {...link()} href="/docs">
//                     <NavigationMenuLinkIcon {...linkIcon()}><Icon {...glyph()} /></NavigationMenuLinkIcon>
//                     <span {...linkLabel()}>Introduction</span>
//                     <span {...linkDescription()}>Start here.</span>
//                   </NavigationMenuLink></li>
//                 </ul>
//               …
//           <ScrollAreaScrollbar />
//         </NavigationMenuContent>
//       </NavigationMenuItem>
//     </NavigationMenuList>
//     <NavigationMenuViewport {...viewport()} />        optional: the shared popup
//     <NavigationMenuIndicator {...indicator()} />      the pill under the open trigger
//   </NavigationMenu>
//
// - States are UI SDK's attributes: `data-open` on items, triggers, contents
//   and the viewport; `data-starting-style` / `data-ending-style` and
//   `data-motion` on contents and the viewport; `data-visible` on the
//   indicator; `aria-current="page"` on a current link; `data-orientation`;
//   and Glaze's `data-current-section` (or the `currentSection` option) on a
//   trigger or bar link whose section holds the current page.
// - The indicator and the viewport are placed by UI SDK's variables
//   (`--active-item-*`, `--viewport-width` / `--viewport-height`,
//   `--transform-origin`), which these styles only read.
// - A content inside the viewport (`[data-slot="navigation-menu-viewport"] >
//   *`) sits at its corner; without a viewport it is a popup on the surface.
// - A long panel stops at the space below its anchor and its body scrolls in
//   Glaze's ScrollArea: the viewport copies UI SDK's `--available-height`
//   into `--panel-height` (UI SDK's variable does not inherit), which the
//   panel reads; without a viewport the panel reads its own
//   `--available-height`. `scroll` and `scrollViewport` take the panel's max height
//   with `max-height: inherit`, so each is the direct child of the one before.
//   Compose them with `scrollAreaStyle()`'s parts (`sa.root(nm.scroll)`, as
//   lists: `navigationMenuStyleList().scroll`). The sliding hover lives in
//   `body`, the rows' offset parent.

export type NavigationMenuStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** A panel's links in two columns (`content()` and `links()`). */
	columns?: boolean
	/**
	 * Marks a trigger or bar link whose section holds the current page (separate
	 * from exact-match `aria-current="page"`). Also read from
	 * `aria-current="true"` and `data-current-section` on the element, so one
	 * `navigationMenuStyle()` call serves the whole bar.
	 */
	currentSection?: boolean
}

type NavigationMenuPart =
	| 'root'
	| 'list'
	| 'item'
	| 'trigger'
	| 'chevron'
	| 'indicator'
	| 'highlight'
	| 'viewport'
	| 'content'
	| 'scroll'
	| 'scrollViewport'
	| 'body'
	| 'links'
	| 'link'
	| 'linkIcon'
	| 'glyph'
	| 'linkLabel'
	| 'linkDescription'

// The surface of a popup: two above the page, a raised part inside one higher.
const surface = [...onPage, surfaceBg.l3, surfaceShadow.l3, surfaceScope[3]]

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`navigationMenuStyleList(options).link`). The style functions are
 * these lists through `stylex.props`, the app's styles last.
 */
export function navigationMenuStyleList(
	options: NavigationMenuStyleOptions = {},
): Record<NavigationMenuPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		list: [s.list] as StyleXStyles[],
		item: [s.item] as StyleXStyles[],
		trigger: [
			touch.target,
			s.trigger,
			options.currentSection ? s.triggerCurrentSection : null,
		] as StyleXStyles[],
		chevron: [s.chevron] as StyleXStyles[],
		indicator: [s.indicator] as StyleXStyles[],
		highlight: [fluidHoverStyles.highlight, s.highlight] as StyleXStyles[],
		viewport: [...surface, s.viewport] as StyleXStyles[],
		content: [...surface, s.content] as StyleXStyles[],
		scroll: [s.scrollRoot] as StyleXStyles[],
		scrollViewport: [s.scrollViewport] as StyleXStyles[],
		// The body lays its links out itself; `links()` is for a `<ul>` inside.
		body: [
			s.links,
			options.columns ? s.linksColumns : null,
			s.body,
		] as StyleXStyles[],
		links: [s.links, options.columns ? s.linksColumns : null] as StyleXStyles[],
		link: [
			s.link,
			options.currentSection ? s.linkCurrentSection : null,
		] as StyleXStyles[],
		linkIcon: [s.linkIcon] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		linkLabel: [s.linkLabel] as StyleXStyles[],
		linkDescription: [s.linkDescription] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type NavigationMenuPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The NavigationMenu look as part functions, one per element of the structure
 * above. Options apply to every part; each part takes extra StyleX styles,
 * which compose after its own and win conflicts. The motion is CSS on UI SDK's
 * attributes: no motion function.
 */
export function navigationMenuStyle(
	options?: NavigationMenuStyleOptions,
): Record<NavigationMenuPart, NavigationMenuPartStyle> {
	const list = navigationMenuStyleList(options)
	const bound = {} as Record<NavigationMenuPart, NavigationMenuPartStyle>
	for (const part of Object.keys(list) as NavigationMenuPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
