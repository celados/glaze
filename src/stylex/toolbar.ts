import type { StyleXStyles } from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toolbarMarker, toolbarStyles as s } from '../styles/toolbar.stylex'
import { buttonStyleList } from './button'
import { bindStyleList } from './compose'
import { inputStyleList } from './input'
import { separatorStyleList } from './separator'

// `@celados/glaze/stylex/toolbar`: the Fluid toolbar, one function per part,
// on UI SDK's Toolbar (`@celados/glaze/primitives/toolbar`). The raw styles
// are src/styles/toolbar.stylex.ts; buttons and links are `stylex/button`'s
// ghost look, the field `stylex/input`, the line `stylex/separator`.
//
// The structure the selectors assume (the contract):
//
//   <Toolbar {...root()} aria-label="Formatting">   `role="toolbar"`, positioned
//     <div {...highlight()} />                      the fluid hover fill, placed
//                                                   by attachFluidHover over the
//                                                   items (`rows`)
//     <ToolbarButton {...button()}>                 a ghost button
//       <svg {...icon()} />                         a glyph,
//       <span {...label()}>Undo</span>              then the label
//     </ToolbarButton>
//     <ToolbarButton {...button({ iconOnly })} aria-label="Bold">…
//     <ToolbarLink {...button()} href="…">…</ToolbarLink>
//     <ToolbarSeparator {...separator()} />         across the toolbar
//     <ToolbarGroup {...group()} aria-label="…">…</ToolbarGroup>
//     <ToolbarInput {...input()} aria-label="Find" />
//   </Toolbar>
//
// - States are UI SDK's: `data-orientation` on the root, the group and the
//   separator (`vertical` lays out a column; a separator's says which way its
//   line runs), `data-disabled` on a field; a disabled button or link is
//   `aria-disabled` (`stylex/button` dims it and keeps its pointer events).
// - Toggles (`stylex/toggle`) join the toolbar as they are: the root's marker
//   turns their own hover fill off, and a pressed one takes no hover (pass
//   `isItemDisabled` for `aria-pressed` / `aria-checked` items).
// - The fluid hover: `attachFluidHover(root, { rows, axis, highlight:
//   highlight(), isItemDisabled })` from `@celados/glaze/motion/fluid-hover`,
//   `rows` the items' `data-slot`s (`toolbar-button`, `toolbar-link`,
//   `toggle`), `axis` the orientation's.

export type ToolbarStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * `'outline'` (default) frames the items 4px in with a hairline, its
	 * corners the items' plus 5px (a capsule stays a capsule); `'ghost'` draws
	 * nothing, for a toolbar inside another surface.
	 */
	variant?: ToolbarVariant
	/**
	 * Raises the toolbar on the card surface (shadow, corner, padding) instead
	 * of the variant's frame.
	 */
	surface?: boolean
	/** For `button`: a square, glyph-only button (name it with `aria-label`). */
	iconOnly?: boolean
	/** For `button`: a glyph precedes the label. */
	leadingIcon?: boolean
	/** For `button`: a glyph follows the label. */
	trailingIcon?: boolean
}

/** How the toolbar is framed: a hairline (`outline`) or nothing (`ghost`). */
export type ToolbarVariant = 'outline' | 'ghost'

type ToolbarPart =
	| 'root'
	| 'highlight'
	| 'button'
	| 'icon'
	| 'label'
	| 'group'
	| 'input'
	| 'separator'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`toolbarStyleList().button`).
 */
export function toolbarStyleList(
	options: ToolbarStyleOptions = {},
): Record<ToolbarPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			toolbarMarker,
			s.root,
			options.surface
				? s.surface
				: (options.variant ?? 'outline') === 'outline'
					? s.outline
					: null,
		] as StyleXStyles[],
		highlight: [fluidHoverStyles.highlight, s.highlight] as StyleXStyles[],
		button: [
			...buttonStyleList({
				variant: 'ghost',
				iconOnly: options.iconOnly,
				leadingIcon: options.leadingIcon,
				trailingIcon: options.trailingIcon,
			}).root,
			s.button,
		] as StyleXStyles[],
		icon: buttonStyleList().icon,
		label: [s.label] as StyleXStyles[],
		group: [s.group] as StyleXStyles[],
		input: inputStyleList({}, [s.input]),
		separator: [...separatorStyleList().root, s.separator] as StyleXStyles[],
	}
}

/**
 * The toolbar's look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles, which
 * compose after its own and win conflicts:
 *
 * `const t = toolbarStyle(); <Toolbar {...t.root()} aria-label="Edit">
 * <ToolbarButton {...toolbarStyle({ iconOnly: true }).button()}
 * aria-label="Bold">…</ToolbarButton><ToolbarSeparator {...t.separator()} />…`
 */
export const toolbarStyle = (options?: ToolbarStyleOptions) =>
	bindStyleList(toolbarStyleList(options))
