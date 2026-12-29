import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { surfaceScope } from '../styles/elevation.stylex'
import { onPage } from '../styles/ground.stylex'
import { popoverSurfaceStyles as s } from '../styles/popover-surface.stylex'
import { anchoredMotionStyles, popupStyles } from '../styles/popup.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { surfaceLevel } from './surface'

// `@celados/glaze/stylex/hover-card`: the Fluid hover card, for UI SDK's
// HoverCard (`@celados/glaze/primitives/hover-card`). The raw styles are
// Popover's single-layer panel (src/styles/popover-surface.stylex.ts) and the
// anchored popup motion (src/styles/popup.stylex.ts).
//
// The structure the selectors assume (the contract):
//
//   <HoverCardTrigger href>…</HoverCardTrigger>   UI SDK's link, unstyled here
//   <HoverCardContent {...content()}>             `data-slot="hover-card-content"`
//     <ScrollArea {...scroll()}>                  Glaze's ScrollArea, the card's
//       <ScrollAreaViewport {...viewport()}>      only child: the preview scrolls
//         <ScrollAreaContent {...body()}>         inside the card, which keeps
//           …the preview                          its radius and shadow; padded,
//                                                 in a column
//
// - `--available-height` does not inherit: `scroll` and `viewport` take the
//   card's max height with `max-height: inherit`, so each must be the direct
//   child of the one before (Popover's panel, the same parts).
// - States are UI SDK's attributes on the content: `data-side`,
//   `data-starting-style` and `data-ending-style`. Enter and exit are CSS
//   transitions on those (UI SDK owns presence), unfolding from the link.
// - The content reads UI SDK's `--available-width`, `--available-height` and
//   `--transform-origin` and sets none of UI SDK's own properties or
//   variables. A preview taller than the room scrolls in the ScrollArea.
// - The content is a raised surface at `level` with the level-3 shadow and sets
//   the `layer` scope to `level`.

export type HoverCardStyleOptions = {
	/** Pins the card to one density step; omitted, the region's size theme. */
	size?: SizeName
	/**
	 * The card's surface level on FF's ladder (1 is the page), clamped to 1..8.
	 * Omitted, 3: two above the page.
	 */
	level?: number
}

type HoverCardPart = 'content' | 'scroll' | 'viewport' | 'body'

/**
 * The ordered StyleX styles of each part, for composing a part's look with
 * another on one element (`hoverCardStyleList().body` as a Glaze
 * `ScrollAreaContent`'s `styles`).
 */
export function hoverCardStyleList(
	options: HoverCardStyleOptions = {},
): Record<HoverCardPart, StyleXStyles[]> {
	const level = surfaceLevel(options.level ?? 3)
	return {
		content: [
			...onPage,
			s.frame,
			popupStyles.inPlace,
			anchoredMotionStyles.moderate,
			options.size ? sizeThemes[options.size] : null,
			surfaceBg[`l${level}`],
			surfaceShadow.l3,
			surfaceScope[level],
		] as StyleXStyles[],
		scroll: [s.scrollRoot] as StyleXStyles[],
		viewport: [s.viewport] as StyleXStyles[],
		body: [s.body] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type HoverCardPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid hover card as part functions, one per element of the structure
 * above: `const hc = hoverCardStyle(); <HoverCardContent {...hc.content()}>
 * <ScrollArea {...hc.scroll()}><ScrollAreaViewport {...hc.viewport()}>
 * <ScrollAreaContent {...hc.body()}>…`. The enter and exit are CSS on UI
 * SDK's presence attributes; no motion function is needed.
 */
export function hoverCardStyle(
	options?: HoverCardStyleOptions,
): Record<HoverCardPart, HoverCardPartStyle> {
	const list = hoverCardStyleList(options)
	const bind =
		(part: HoverCardPart): HoverCardPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		content: bind('content'),
		scroll: bind('scroll'),
		viewport: bind('viewport'),
		body: bind('body'),
	}
}
