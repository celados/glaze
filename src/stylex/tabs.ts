import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { tabsStyles as s } from '../styles/tabs.stylex'
import { sizeThemes } from '../styles/theme-names'
import { touch } from '../styles/touch'
import { toSolid } from './compose'

// `@celados/glaze/stylex/tabs`: the Fluid Functionalism Tabs look (`subtle`)
// and Glaze's `underline`, one function per part. The raw styles are
// src/styles/tabs.stylex.ts. For a row of page links (`<nav>` + `<a>` with
// `aria-current="page"`, no tablist or panels), use `@celados/glaze/stylex/nav-links`.
//
// The structure the selectors assume (the contract):
//
//   <Tabs {...root()}>                         UI SDK's root
//     <TabsList {...list()}>                   `data-slot="tabs-list"`
//       <TabsTab {...tab()} value="a">         `data-slot="tabs-tab"`, a
//                                              direct child of the list
//         <TabsTabIcon {...icon()}>            optional, before the label
//           <Icon {...glyph()} />
//         </TabsTabIcon>
//         <span {...label()}>                  the label cell: two copies
//           <span aria-hidden="true" {...labelReserve()}>Account</span>
//           <span {...labelText()}>Account</span>
//         </span>
//       </TabsTab>
//       <TabsIndicator {...indicator()} />     inside the list, after the tabs
//     </TabsList>
//     <TabsPanel {...panel()} value="a">…</TabsPanel>
//   </Tabs>
//
// - States are UI SDK's attributes: `data-selected` and `data-disabled` on a
//   tab, `data-orientation` on every part. The icon, glyph and label parts read
//   their tab's state through `[data-slot="tabs-tab"]` ancestors; the list dims
//   the indicator with `:has(> [data-slot="tabs-tab"]…:hover)`, so tabs are the
//   list's direct children.
// - The indicator is placed by UI SDK's `--active-tab-*` variables, which it
//   only reads; it travels on the `moderate` spring in CSS.
// - `labelReserve` is a hidden semibold copy that reserves the selected width,
//   so selecting a tab does not move the indicator. Keep it `aria-hidden`.
// - `activeLabel` (subtle): wrap the label cell of a tab that has an icon in
//   `<span {...collapse()}><span {...collapseInner()}>…</span></span>`; it
//   opens only on the selected tab. The collapsed text still names the tab.
// - Glaze's `Tabs` defaults `activation` to `manual` for `subtle` (FF's tabs
//   select on Enter or Space) and `automatic` for `underline`; a composed tabs
//   sets it on UI SDK's root itself.
// - The hover pill is one surface sliding between the tabs: attach
//   `attachFluidHover` (`@celados/glaze/motion/fluid-hover`) to the list with
//   `rows: '[role="tab"]'`, `highlight: highlight()` and the selected tab
//   disabled (`isItemDisabled: (tab) => tab.hasAttribute('data-selected')`).
//   The focus ring is each tab's outline.

/**
 * `subtle` (FF Tabs): standalone pills with a tinted selection. `underline` (a
 * Glaze extension): text tabs over a hairline with a sliding underline.
 */
export type TabsVariant = 'subtle' | 'underline'

export type TabsStyleOptions = {
	/** Omitted, `subtle`. */
	variant?: TabsVariant
	/**
	 * `subtle` only: the tabs' labels collapse to their icon except on the
	 * selected tab (the `collapse` parts). Drops the icon-to-label gap, which the
	 * collapse carries.
	 */
	activeLabel?: boolean
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
}

type TabsPart =
	| 'root'
	| 'list'
	| 'tab'
	| 'icon'
	| 'glyph'
	| 'label'
	| 'labelReserve'
	| 'labelText'
	| 'collapse'
	| 'collapseInner'
	| 'indicator'
	| 'highlight'
	| 'panel'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`tabsStyleList(options).tab`). The style functions are these lists
 * through `stylex.props`, the app's styles last.
 */
export function tabsStyleList(
	options: TabsStyleOptions = {},
): Record<TabsPart, StyleXStyles[]> {
	const underline = options.variant === 'underline'
	const subtle = !underline
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
			subtle && s.rootSubtle,
		] as StyleXStyles[],
		list: [
			s.list,
			underline && s.listUnderline,
			fade.fadeX,
			s.fadeSize,
		] as StyleXStyles[],
		tab: [
			touch.cell,
			s.tab,
			subtle && !options.activeLabel && s.tabGap,
			underline && s.tabUnderline,
		] as StyleXStyles[],
		icon: [s.icon] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		label: [s.labelCell] as StyleXStyles[],
		labelReserve: [s.stack, s.trim, s.ghost] as StyleXStyles[],
		labelText: [s.stack, s.trim, s.label] as StyleXStyles[],
		collapse: [s.collapse] as StyleXStyles[],
		collapseInner: [s.collapseInner] as StyleXStyles[],
		indicator: [
			s.indicator,
			underline ? s.indicatorUnderline : s.indicatorSubtle,
		] as StyleXStyles[],
		highlight: [
			fluidHoverStyles.highlight,
			s.highlight,
			underline ? s.highlightUnderline : s.highlightSubtle,
		] as StyleXStyles[],
		panel: [s.panel] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TabsPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Tabs look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const t = tabsStyle({ variant: 'underline' }); <Tabs {...t.root()}
 * activation="automatic"><TabsList {...t.list()}><TabsTab {...t.tab()}
 * value="a"><span {...t.label()}>…</span></TabsTab><TabsIndicator
 * {...t.indicator()} /></TabsList><TabsPanel {...t.panel()} value="a">…`
 */
export function tabsStyle(
	options?: TabsStyleOptions,
): Record<TabsPart, TabsPartStyle> {
	const list = tabsStyleList(options)
	const bound = {} as Record<TabsPart, TabsPartStyle>
	for (const part of Object.keys(list) as TabsPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
