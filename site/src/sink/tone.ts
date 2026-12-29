import { colors } from '@celados/glaze/tokens.stylex'
import * as amber from '@celados/glaze/tokens/brands/amber.stylex'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import * as indigo from '@celados/glaze/tokens/brands/indigo.stylex'
import * as jade from '@celados/glaze/tokens/brands/jade.stylex'
import * as orange from '@celados/glaze/tokens/brands/orange.stylex'
import * as sage from '@celados/glaze/tokens/grays/sage.stylex'
import * as sand from '@celados/glaze/tokens/grays/sand.stylex'
import * as slate from '@celados/glaze/tokens/grays/slate.stylex'
import { region, type RegionMode } from '@celados/glaze/tokens/regions'
import * as stylex from '@stylexjs/stylex'

/**
 * A tile's ground, as a Glaze region (docs/color-regions.md). `white` and
 * `paper` stand on the page and follow the visitor's settings; the colored
 * tones are a brand's tint or solid ground; `ink` and `blueprint` are dark
 * whatever the page's mode. Everything inside a tile, Glaze components and
 * the popups they open included, reads the tile's colors.
 */
const tones = {
	white: () => [s.white],
	paper: () => [s.paper],
	ink: () => region({ gray: sand, brand: orange, mode: 'dark' }),
	blueprint: () =>
		region({ ground: 'tint', gray: slate, brand: indigo, mode: 'dark' }),
	signal: (mode: RegionMode) =>
		region({ ground: 'solid', gray: sand, brand: orange, mode }),
	sage: (mode: RegionMode) =>
		region({ ground: 'tint', gray: sage, brand: jade, mode }),
	sky: (mode: RegionMode) =>
		region({ ground: 'tint', gray: slate, brand: blue, mode }),
	butter: (mode: RegionMode) =>
		region({ ground: 'tint', gray: sand, brand: amber, mode }),
} as const

export type ToneId = keyof typeof tones

const s = stylex.create({
	white: { backgroundColor: colors.card },
	paper: { backgroundColor: colors.muted },
})

/** The styles of a tile's ground, given the page's mode. */
export const toneStyles = (tone: ToneId, mode: RegionMode) => tones[tone](mode)
