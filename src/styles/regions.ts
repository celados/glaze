import type { StyleXStyles, Theme } from '@stylexjs/stylex'

import type { brandScale } from './tokens.stylex'

import { pageGround } from './ground.stylex'
import { pageRoles } from './page-roles.stylex'
import {
	coloredGround,
	regionPaint,
	solidBrand,
	solidColors,
	tintBrand,
	tintColors,
} from './regions.stylex'

// `@celados/glaze/tokens/regions` (docs/color-regions.md): an element that
// stands on the page, on its brand's tint or on its brand's solid color. Its
// own entry, so an app without regions pays nothing for the ground themes.

/** The mode a region's bundles are taken for. */
export type RegionMode = 'light' | 'dark' | 'system'

// oxlint-disable-next-line typescript/no-explicit-any -- any var group
type Bundle = readonly (Theme<any> | StyleXStyles)[]

/**
 * A module with a bundle per mode, passed as the module itself (never an id):
 * a stock gray or brand (`import * as slate from
 * '@celados/glaze/tokens/grays/slate.stylex'`), `themes`, a `glaze palette`
 * module, or an app's own `{ light, dark, system }`.
 */
export type RegionBundles = {
	readonly light: Bundle
	readonly dark: Bundle
	readonly system: Bundle
}

// oxlint-disable-next-line typescript/no-explicit-any -- any var group
type ScaleBundle = readonly [
	Theme<typeof brandScale>,
	...(Theme<any> | StyleXStyles)[],
]

/**
 * A brand module that carries a scale (and its ground pairs): its bundles
 * start with the `brandScale` theme, `[scaleLight, brandRoles, ...pageRoles]
 * as const`. A stock brand (`import * as blue from
 * '@celados/glaze/tokens/brands/blue.stylex'`), a `glaze palette` module, or an
 * app's own written that way. A gray bundle, `themes` or `brandDefault` (FF's
 * brand has no scale) is not one: a tint or solid ground on it has no color.
 */
export type RegionBrand = {
	readonly light: ScaleBundle
	readonly dark: ScaleBundle
	readonly system: ScaleBundle
}

/**
 * Where a region stands and what it names. A tint or solid ground stands on
 * its brand's scale, so it names the brand; a gray is named only to change the
 * neutrals (or the mode) and is inherited otherwise.
 */
export type Region =
	| {
			/** The page (default): the nearest palettes, as they are. */
			ground?: 'page'
			gray?: RegionBundles
			brand?: RegionBundles
			mode?: RegionMode
	  }
	| {
			/** The brand's step 3, or its solid color, with their proven inks. */
			ground: 'tint' | 'solid'
			/** Required: the ground is this brand's scale, in this mode. */
			brand: RegionBrand
			gray?: RegionBundles
			mode?: RegionMode
	  }

const grounds = {
	page: [...pageRoles, pageGround],
	tint: [tintColors, tintBrand, coloredGround],
	solid: [solidColors, solidBrand, coloredGround],
} as const

/**
 * The styles of one region's element, for `stylex.props(...region(r))`: the
 * named gray's and brand's bundles for `mode` (default `system`), the ground's
 * role themes, and the region's paint (its ground color and ink, and
 * `color-scheme` for a pinned mode; `system` follows the page's).
 *
 * - A gray left out is inherited: the region emits no palette theme. Name it
 *   at the root (`region({ gray: themes, brand: violet })`) and to change the
 *   neutrals or the mode. A named gray is a mode bundle, which restarts the
 *   surface ladder at the page level, as any scoped mode bundle does.
 * - A region that changes mode restates its brand (and gray), so nothing it
 *   reads is left at the parent's mode.
 * - Popups opened inside and Cards placed on a tint or solid ground return to
 *   the page by themselves.
 */
export function region(r: Region): StyleXStyles[] {
	const mode = r.mode ?? 'system'
	const list: unknown[] = [
		...(r.gray?.[mode] ?? []),
		...(r.brand?.[mode] ?? []),
		...grounds[r.ground ?? 'page'],
		regionPaint.ground,
		mode === 'system' ? null : regionPaint[mode],
	]
	// Themes are objects StyleX merges by variable group, like a style.
	return list as StyleXStyles[]
}
