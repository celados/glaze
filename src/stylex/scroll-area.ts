import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg, StyleProps } from './compose'

import {
	scrollbarMarker,
	scrollAreaStyles as s,
} from '../styles/scroll-area.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/scroll-area`: the Fluid Functionalism scroll area
// look, one function per part. The raw styles are
// src/styles/scroll-area.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <ScrollArea {...root()}>                    UI SDK's root: give it a size
//     <ScrollAreaViewport {...viewport()}>      the real scroller
//       <ScrollAreaContent {...content()}>…</ScrollAreaContent>
//     </ScrollAreaViewport>
//     <ScrollAreaScrollbar {...scrollbar()}>    one per axis (`orientation`)
//       <ScrollAreaThumb {...thumb()} />        inside its scrollbar
//     </ScrollAreaScrollbar>
//     <ScrollAreaCorner {...corner()} />        with two scrollbars
//   </ScrollArea>
//
// - States are UI SDK's attributes on the scrollbar: `data-visible` (by the
//   root's `type`, after its `scrollHideDelay`), `data-orientation` and
//   `data-dragging` (also on the thumb). The track fades with `data-visible`
//   and lets presses through while hidden.
// - The scrollbar carries the scrollbar marker: the thumb widens and darkens
//   on its scrollbar's `:hover` (`when.ancestor`), so the thumb must sit inside
//   it.
// - UI SDK sizes and moves the thumb (`--scroll-area-thumb-*`) and keeps each
//   scrollbar out of the corner; nothing here sets those. No JavaScript runs
//   while scrolling.
// - Composing with another component's scrolling parts (a popover's body),
//   pass that component's lists to these functions: `root(popoverStyleList()
//   .scroll)`.
// - `fade` masks the viewport toward the edges with more to scroll (FF's
//   `scroll-fade` / `scroll-fade-x`), driven by the viewport's own scroll
//   timeline: CSS only, and absent where scroll-driven animations are not
//   supported (Firefox).

export type ScrollAreaStyleOptions = {
	/**
	 * Fades the viewport's content toward the edges that have more to scroll:
	 * `vertical` the top and bottom, `horizontal` the start and end. The true
	 * start and end stay crisp until scrolled past (48px ramps).
	 */
	fade?: 'vertical' | 'horizontal'
}

type ScrollAreaPart =
	| 'root'
	| 'viewport'
	| 'content'
	| 'scrollbar'
	| 'thumb'
	| 'corner'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`scrollAreaStyleList().viewport`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function scrollAreaStyleList(
	options: ScrollAreaStyleOptions = {},
): Record<ScrollAreaPart, StyleXStyles[]> {
	const edges =
		options.fade === 'vertical'
			? fade.fade
			: options.fade === 'horizontal'
				? fade.fadeX
				: null
	return {
		root: [s.root] as StyleXStyles[],
		viewport: [s.viewport, edges] as StyleXStyles[],
		content: [s.content] as StyleXStyles[],
		scrollbar: [scrollbarMarker, s.scrollbar] as StyleXStyles[],
		thumb: [s.thumb] as StyleXStyles[],
		corner: [s.corner] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ScrollAreaPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The scroll area look as part functions, one per element of the structure
 * above. Each part takes extra StyleX styles (or a `stylex.createTheme` theme),
 * which compose after its own and win conflicts:
 *
 * `const sa = scrollAreaStyle(); <ScrollArea {...sa.root()}><ScrollAreaViewport
 * {...sa.viewport()}>…</ScrollAreaViewport><ScrollAreaScrollbar
 * {...sa.scrollbar()}><ScrollAreaThumb {...sa.thumb()} /></ScrollAreaScrollbar>
 * </ScrollArea>`
 *
 * The thumb's fade and widening are CSS; no motion function is needed.
 * `scrollAreaStyle({ fade: 'vertical' }).viewport()` adds the edge fade.
 */
export function scrollAreaStyle(
	options?: ScrollAreaStyleOptions,
): Record<ScrollAreaPart, ScrollAreaPartStyle> {
	const list = scrollAreaStyleList(options)
	const bound = {} as Record<ScrollAreaPart, ScrollAreaPartStyle>
	for (const part of Object.keys(list) as ScrollAreaPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
