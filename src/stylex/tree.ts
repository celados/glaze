import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	checkboxMarker,
	checkboxStyles as box,
} from '../styles/checkbox.stylex'
import { sizeThemes } from '../styles/theme-names'
import { treeStyles as t } from '../styles/tree.stylex'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/tree`: the Fluid Functionalism tree look, one function
// per part, on UI SDK's Tree (`@celados/glaze/primitives/tree`). The raw styles
// are src/styles/tree.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Tree {...root()}>
//     <TreeItem {...item()}>                       the focus target, bare
//       <TreeItemLabel {...row()}>                 the row; its item's state
//         <TreeItemIndicator {...indicator()}><svg {...glyph()} /></TreeItemIndicator>
//         <TreeItemCheckbox {...checkbox()}>       with `checkable` only
//           <svg viewBox="0 0 24 24" aria-hidden="true" {...mark()}>
//             <path d="M6 12L10 16L18 8" pathLength="1" {...checkPath()} />
//           </svg>
//           <svg viewBox="0 0 24 24" aria-hidden="true" {...mark()}>
//             <path d="M7 12H17" pathLength="1" {...dashPath()} />
//           </svg>
//         </TreeItemCheckbox>
//         <Icon {...icon()} />
//         <span {...text()}>…</span>
//       </TreeItemLabel>
//       <TreeGroup {...group()}>…items…</TreeGroup>
//     </TreeItem>
//   </Tree>
//
// - The row is the item's direct child: the keyboard ring is drawn on it
//   while the item is `:focus-visible`, and it indents by the item's
//   `--tree-level` (inherited).
// - The indicator turns on `data-expanded` and hides (keeping its slot) when
//   it has no `data-branch`.
// - The checkbox is the checkbox square (`stylex/checkbox`'s look) on UI SDK's
//   `data-checked` / `data-indeterminate`, rendered only in a `checkable`
//   tree. Its marks are its grandchildren: the tick
//   draws on `data-checked`, the dash on `data-indeterminate`.
// - The group slides between UI SDK's `--tree-group-height` and 0 on
//   `data-starting-style` / `data-ending-style`.

export type TreeStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type TreePart =
	| 'root'
	| 'item'
	| 'row'
	| 'indicator'
	| 'glyph'
	| 'checkbox'
	| 'mark'
	| 'checkPath'
	| 'dashPath'
	| 'icon'
	| 'text'
	| 'group'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function treeStyleList(
	options: TreeStyleOptions = {},
): Record<TreePart, StyleXStyles[]> {
	return {
		root: ordered(options.size ? sizeThemes[options.size] : null, t.root),
		item: ordered(t.item),
		row: ordered(t.row),
		indicator: ordered(t.indicator),
		glyph: ordered(t.glyph),
		checkbox: ordered(checkboxMarker, box.square, t.checkbox),
		mark: ordered(box.mark),
		checkPath: ordered(t.checkPath),
		dashPath: ordered(t.dashPath),
		icon: ordered(t.icon),
		text: ordered(t.text),
		group: ordered(t.group),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TreePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism tree look as part functions, one per element of the
 * structure above; each part takes extra StyleX styles, which compose after its
 * own and win conflicts:
 *
 * `const look = treeStyle(); <TreeItem {...look.item()}><TreeItemLabel
 * {...look.row()}>…</TreeItemLabel></TreeItem>`
 */
export function treeStyle(
	options?: TreeStyleOptions,
): Record<TreePart, TreePartStyle> {
	const list = treeStyleList(options)
	const parts = {} as Record<TreePart, TreePartStyle>
	for (const part of Object.keys(list) as TreePart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
