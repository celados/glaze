import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { surfaceScope } from '../styles/elevation.stylex'
import { onPage } from '../styles/ground.stylex'
import { popoverSurfaceStyles as s } from '../styles/popover-surface.stylex'
import { popupMotionStyles, popupStyles } from '../styles/popup.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { surfaceLevel } from './surface'

// `@celados/glaze/stylex/popover`: the Fluid popover panel, one function per
// part. The raw styles are src/styles/popover-surface.stylex.ts (the panel)
// and src/styles/popup.stylex.ts (the size per presentation and the motion).
//
// The structure the selectors assume (the contract):
//
//   <Popover.Content {...content()}>       UI SDK's `role="dialog"`,
//                                          `data-slot="popover-content"`
//     <ScrollArea {...scroll()}>           UI SDK's ScrollArea, the panel's
//       <ScrollAreaViewport {...viewport()}> only child: the body scrolls
//         <ScrollAreaContent {...body()}>  inside the panel, which keeps its
//           <Popover.Title {...title()} /> radius and shadow
//           <Popover.Description {...description()} />
//           …
//
// - States are UI SDK's attributes on the content: `data-presentation`
//   (`popover` or `sheet`), `data-side`, `data-starting-style` and
//   `data-ending-style`. Enter and exit are CSS transitions on those (UI SDK
//   owns presence); a sheet is moved and swiped by UI SDK, untouched here.
// - The content reads UI SDK's `--available-width`, `--available-height` and
//   `--transform-origin` and sets none of UI SDK's own properties or variables
//   (position, `--anchor-*`, `--drawer-*`).
// - `--available-height` does not inherit: `scroll` and `viewport` take the
//   content's max height with `max-height: inherit`, so each must be the direct
//   child of the one before.
// - The content is a raised surface at `level` with the level-3 shadow and sets
//   the `layer` scope to `level`, so raised parts inside resolve against it. The
//   pre-bound `PopoverContent` opens two levels above the surface it sits on
//   and provides `level` to its children.

export type PopoverStyleOptions = {
	/** Pins the panel to one density step; omitted, the region's size theme. */
	size?: SizeName
	/**
	 * The panel's own surface level on FF's ladder (1 is the page), clamped to
	 * 1..8. Omitted, 3: two above the page.
	 */
	level?: number
}

type PopoverPart =
	| 'content'
	| 'scroll'
	| 'viewport'
	| 'body'
	| 'title'
	| 'description'

/**
 * The ordered StyleX styles of each part, for composing a part's look with
 * another component's on one element (`popoverStyleList(options).body` as a
 * Glaze `ScrollAreaContent`'s `styles`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function popoverStyleList(
	options: PopoverStyleOptions = {},
): Record<PopoverPart, StyleXStyles[]> {
	const level = surfaceLevel(options.level ?? 3)
	return {
		content: [
			// Opened from any ground, the panel reads the page's roles.
			...onPage,
			s.frame,
			// Size per presentation: floating beside the anchor, or a sheet.
			popupStyles.presentation,
			popupStyles.inPlace,
			popupMotionStyles.moderate,
			options.size ? sizeThemes[options.size] : null,
			surfaceBg[`l${level}`],
			surfaceShadow.l3,
			// A raised part inside (a menu) lands one step higher.
			surfaceScope[level],
		] as StyleXStyles[],
		scroll: [s.scrollRoot] as StyleXStyles[],
		viewport: [s.viewport] as StyleXStyles[],
		body: [s.body] as StyleXStyles[],
		title: [s.title] as StyleXStyles[],
		description: [s.description] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type PopoverPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid popover panel as part functions, one per element of the structure
 * above. Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const po = popoverStyle(); <PopoverContent {...po.content()}><ScrollArea
 * {...po.scroll()}><ScrollAreaViewport {...po.viewport()}><ScrollAreaContent
 * {...po.body()}><PopoverTitle {...po.title()}>Share</PopoverTitle>…`
 *
 * The enter and exit are CSS on UI SDK's presence attributes; no motion
 * function is needed.
 */
export function popoverStyle(
	options?: PopoverStyleOptions,
): Record<PopoverPart, PopoverPartStyle> {
	const list = popoverStyleList(options)
	const bind =
		(part: PopoverPart): PopoverPartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		content: bind('content'),
		scroll: bind('scroll'),
		viewport: bind('viewport'),
		body: bind('body'),
		title: bind('title'),
		description: bind('description'),
	}
}
