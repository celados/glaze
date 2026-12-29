import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { drawerStyles as s } from '../styles/drawer.stylex'
import { surfaceScope } from '../styles/elevation.stylex'
import { onPage } from '../styles/ground.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'
import { surfaceLevel } from './surface'

// `@celados/glaze/stylex/drawer`: the Fluid drawer, one function per part, for
// UI SDK's Drawer (`@celados/glaze/primitives/drawer`). The raw styles are
// src/styles/drawer.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <DrawerBackdrop {...backdrop()} />   UI SDK's `data-slot="drawer-backdrop"`
//   <DrawerContent {...content()}>       `role="dialog"`, in UI SDK's viewport,
//     <DrawerHandle {...handle()} />     `data-side` on it
//     <DrawerTitle {...title()} />
//     <DrawerDescription {...description()} />
//     …                                  long content: a ScrollArea with
//   </DrawerContent>                     `flex: 1; min-height: 0`
//
// - The sheet's size and corners follow UI SDK's `data-side` (`top`, `right`,
//   `bottom`, `left`): the edge away from the screen's is rounded, a bottom or
//   top sheet spans the width, a side sheet the height.
// - UI SDK moves the sheet (`translate`), fades the backdrop (`opacity`) and
//   writes the `--drawer-*` variables: nothing here sets them. The sheet reads
//   `--visual-viewport-height` (inherited from UI SDK's viewport).
// - The content is a raised surface at `level` with the level-3 shadow (FF's
//   mobile drawer: `surfaceClasses(substrate + 2, 3)`) and sets the `layer`
//   scope to `level`.

export type DrawerStyleOptions = {
	/** Pins the sheet to one density step; omitted, the region's size theme. */
	size?: SizeName
	/**
	 * The sheet's surface level on FF's ladder (1 is the page), clamped to 1..8.
	 * Omitted, 3: two above the page.
	 */
	level?: number
}

type DrawerPart = 'backdrop' | 'content' | 'handle' | 'title' | 'description'

/**
 * The ordered StyleX styles of each part, for composing a part's look with
 * another on one element. The style functions are these lists through
 * `stylex.props`, the app's styles last.
 */
export function drawerStyleList(
	options: DrawerStyleOptions = {},
): Record<DrawerPart, StyleXStyles[]> {
	const level = surfaceLevel(options.level ?? 3)
	return {
		backdrop: [...onPage, s.backdrop] as StyleXStyles[],
		content: [
			...onPage,
			s.sheet,
			options.size ? sizeThemes[options.size] : null,
			surfaceBg[`l${level}`],
			surfaceShadow.l3,
			surfaceScope[level],
		] as StyleXStyles[],
		handle: [s.handle] as StyleXStyles[],
		title: [s.title] as StyleXStyles[],
		description: [s.description] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type DrawerPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid drawer as part functions, one per element of the structure above:
 * `const d = drawerStyle(); <DrawerBackdrop {...d.backdrop()} /><DrawerContent
 * {...d.content()}><DrawerHandle {...d.handle()} aria-label="Resize" />…`. UI
 * SDK moves the sheet; no motion function is needed.
 */
export function drawerStyle(
	options?: DrawerStyleOptions,
): Record<DrawerPart, DrawerPartStyle> {
	const list = drawerStyleList(options)
	const parts = {} as Record<DrawerPart, DrawerPartStyle>
	for (const part of Object.keys(list) as DrawerPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
