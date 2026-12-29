import * as stylex from '@stylexjs/stylex'

import { pageRoles } from './page-roles.stylex'

// What a Glaze Card needs to know about the ground it stands on
// (docs/color-regions.md). FF's Card is transparent and borderless, which on
// the page is FF's look; on a tint or solid region (`@celados/glaze/tokens/
// regions`) a Card returns to the page (`pageColors`, `pageBrand`), so it must
// also paint the page under its content. The region sets the fill; the page
// and every popup root leave it transparent.

export const ground = stylex.defineVars({
	/**
	 * The fill of a Card or CardGroup: transparent on the page, the palette's
	 * `card` on a tint or solid region (resolved on the region, so it is the
	 * page's, or the region's own gray's).
	 */
	card: 'transparent',
})

/** The page ground: Cards stay transparent. */
export const pageGround = stylex.createTheme(ground, { card: 'transparent' })

/**
 * What a popup root (Popover, Select, Menu, Combobox, Dialog, Drawer, Tooltip,
 * HoverCard, NavigationMenu, Toast) applies on its own element: the page's
 * roles, read from the nearest palettes, and a transparent Card fill, whatever
 * ground it opens from.
 */
export const onPage = [...pageRoles, pageGround]
