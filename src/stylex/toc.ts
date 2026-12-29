import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { sizeThemes } from '../styles/theme-names'
import { tocStyles as s } from '../styles/toc.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/toc`: Fluid Functionalism's TableOfContents look, one
// function per part. The raw styles are `src/styles/toc.stylex.ts`; the motion
// that drives them is `@celados/glaze/motion/toc` (`attachToc`).
//
// The structure the selectors and the motion assume (the contract), with
// `look = tocStyle({ side, count })` for the rail and
// `row = tocStyle({ side, index, level, current })` per row (the options pick the
// look; a part function takes only the app's styles):
//
//   <nav {...look.nav()} data-slot="toc" data-side="left">        the rail; `data-open` while open
//     <div {...look.panel()} data-slot="toc-panel">             the list's box
//       <div {...look.surface()} data-slot="toc-surface" />     the menus' surface, aria-hidden
//       <ScrollArea {...look.scroll()}>                         cut to the view when the list is taller
//         <ScrollAreaViewport {...look.viewport()}>             UI SDK's data-slot="scroll-area-viewport", which the motion scrolls
//           <ScrollAreaContent>
//             <ul {...look.list()} data-slot="toc-list">        the fluid hover scope
//               <li {...row.item()}>
//                 <a {...row.link()} data-slot="toc-link" data-fluid-hover-index="0"
//                    href="#id" aria-current="location">
//                   <span {...row.bar()} data-slot="toc-bar" aria-hidden="true" />
//                   <span {...row.label()} data-slot="toc-label">
//                     <span {...row.text()} data-slot="toc-text">Install</span>
//                     <span {...row.ghost()} aria-hidden="true">Install</span>
//                   </span>
//                 </a>
//               </li>
//             </ul>
//           </ScrollAreaContent>
//         </ScrollAreaViewport>
//       </ScrollArea>
//     </div>
//   </nav>
//
// - `count` sizes the closed rail (`count` bars); `side` puts the
//   bars on that edge and opens the list toward the other.
// - `highlight` is the hover highlight's look for `attachToc`, not an element
//   you render.
// - `tooltip` goes on the cut label's TooltipContent: it shows words only and
//   never takes the pointer.

export type TocStyleOptions = {
	/** Pins the rail and list to one density step; omitted, they follow the size theme. */
	size?: SizeName
	/** The margin the rail sits in: bars line up on that edge, the list opens toward the other. */
	side?: 'left' | 'right'
	/** The number of headings (`nav`): the closed rail is one bar's pitch per heading tall. */
	count?: number
	/** The row's index in the list (`link`). */
	index?: number
	/** The heading's level, 1 to 3 (`bar`, `label`): a shorter bar and an indented label. */
	level?: 1 | 2 | 3
	/** The row is the current section (`text`): set at the semibold weight. */
	current?: boolean
}

type TocPart =
	| 'nav'
	| 'panel'
	| 'surface'
	| 'scroll'
	| 'viewport'
	| 'list'
	| 'item'
	| 'link'
	| 'bar'
	| 'label'
	| 'text'
	| 'ghost'
	| 'highlight'
	| 'tooltip'

const bars = { 1: s.bar1, 2: s.bar2, 3: s.bar3 } as const
const levels = { 1: s.level1, 2: s.level2, 3: s.level3 } as const

/** The ordered StyleX styles of each part. */
export function tocStyleList(
	options: TocStyleOptions = {},
): Record<TocPart, StyleXStyles[]> {
	const right = options.side === 'right'
	const level = options.level ?? 1
	return {
		nav: [
			options.size ? sizeThemes[options.size] : null,
			s.nav,
			options.count !== undefined ? s.count(String(options.count)) : null,
		] as StyleXStyles[],
		panel: [s.panel, right ? s.panelRight : s.panelLeft] as StyleXStyles[],
		surface: [s.surface, right ? s.surfaceRight : null] as StyleXStyles[],
		scroll: [s.scroll] as StyleXStyles[],
		viewport: [s.viewport] as StyleXStyles[],
		list: [s.list] as StyleXStyles[],
		item: [s.item] as StyleXStyles[],
		link: [
			s.link,
			options.index !== undefined ? s.index(String(options.index)) : null,
		] as StyleXStyles[],
		bar: [s.bar, right ? s.barRight : s.barLeft, bars[level]] as StyleXStyles[],
		label: [
			s.label,
			right ? s.labelRight : null,
			levels[level],
		] as StyleXStyles[],
		text: [s.text, options.current ? s.textCurrent : null] as StyleXStyles[],
		ghost: [s.ghost] as unknown as StyleXStyles[],
		highlight: [
			fluidHoverStyles.highlight,
			s.highlight,
			right ? s.highlightRight : null,
		] as StyleXStyles[],
		tooltip: [s.tooltip] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TocPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Toc look as part functions, one per element of the structure above:
 * `const t = tocStyle({ level: 2, side: 'left' }); <span {...t.bar()} />`.
 */
export function tocStyle(
	options?: TocStyleOptions,
): Record<TocPart, TocPartStyle> {
	const list = tocStyleList(options)
	const bound = {} as Record<TocPart, TocPartStyle>
	for (const part of Object.keys(list) as TocPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
