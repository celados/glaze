import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { listboxStyles as l } from '../styles/listbox.stylex'
import { selectStyles as s } from '../styles/select.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/listbox`: the Fluid Functionalism listbox look, one
// function per part, on UI SDK's Listbox (`@celados/glaze/primitives/listbox`).
// The raw styles are src/styles/listbox.stylex.ts, over the Select's rows.
//
// The structure the selectors assume (the contract):
//
//   <Listbox {...root()}>                        the list, a hairline box
//     <ScrollArea styles={scrollArea}>           Glaze's ScrollArea: pass the
//       <ScrollAreaViewport styles={scrollViewport}>   lists of
//         <ScrollAreaContent styles={scrollContent}>   `listboxStyleList()`
//     <ListboxItem {...item()}>
//       <ListboxItemIcon {...itemIcon()}><Icon {...itemIconGlyph()} /></ListboxItemIcon>
//       <span {...itemText()}>…</span>
//       <ListboxItemIndicator keepMounted {...itemIndicator()}>
//         <svg {...check()}><path pathLength="1" {...checkPath()} /></svg>
//       </ListboxItemIndicator>
//     </ListboxItem>
//     <ListboxGroup {...group()}><ListboxGroupLabel {...groupLabel()} />…</ListboxGroup>
//     <ListboxSeparator {...separator()} />
//         </ScrollAreaContent>
//       </ScrollAreaViewport>
//       <ScrollAreaScrollbar />
//     </ScrollArea>
//   </Listbox>
//
// - A row lights through `data-highlighted` (the focused option) and
//   `data-selected`; the keyboard ring is its `:focus-visible`. Text, glyph
//   and tick must sit inside the row.
// - Neighbouring chosen rows merge (`[data-selected] + [data-selected]`): rows
//   must be siblings for that, so a group's rows merge among themselves.
// - `data-orientation="horizontal"` on the list lays rows in a line.

export type ListboxStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** A maximum height in pixels: past it, the list scrolls. */
	maxHeight?: number
}

type ListboxPart =
	| 'root'
	| 'scrollArea'
	| 'scrollViewport'
	| 'scrollContent'
	| 'highlight'
	| 'item'
	| 'itemIcon'
	| 'itemIconGlyph'
	| 'itemText'
	| 'itemIndicator'
	| 'check'
	| 'checkPath'
	| 'group'
	| 'groupLabel'
	| 'separator'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function listboxStyleList(
	options: ListboxStyleOptions = {},
): Record<ListboxPart, StyleXStyles[]> {
	return {
		root: ordered(
			options.size ? sizeThemes[options.size] : null,
			l.box,
			options.maxHeight ? l.fixedHeight(options.maxHeight) : null,
		),
		scrollArea: ordered(l.scrollRoot),
		scrollViewport: ordered(l.viewport),
		scrollContent: ordered(fluidHoverStyles.list, l.rows),
		highlight: ordered(fluidHoverStyles.highlight, s.highlight),
		item: ordered(s.row, l.row),
		itemIcon: ordered(s.rowIcon),
		itemIconGlyph: ordered(s.rowIconGlyph),
		itemText: ordered(s.rowText),
		itemIndicator: ordered(s.checkSlot),
		check: ordered(s.check),
		checkPath: ordered(s.checkPath),
		group: ordered(s.group),
		groupLabel: ordered(s.groupLabel),
		separator: ordered(s.separator),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ListboxPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism listbox look as part functions, one per element of
 * the structure above; each part takes extra StyleX styles, which compose after
 * its own and win conflicts:
 *
 * `const look = listboxStyle({ maxHeight: 240 }); <Listbox {...look.root()}
 * aria-label="Topics">…</Listbox>`
 */
export function listboxStyle(
	options?: ListboxStyleOptions,
): Record<ListboxPart, ListboxPartStyle> {
	const list = listboxStyleList(options)
	const parts = {} as Record<ListboxPart, ListboxPartStyle>
	for (const part of Object.keys(list) as ListboxPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
