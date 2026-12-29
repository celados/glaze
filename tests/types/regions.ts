import { brandRoles } from '../../src/styles/brand-roles.stylex'
import * as blue from '../../src/styles/brands/blue.stylex'
import * as slate from '../../src/styles/grays/slate.stylex'
import { pageRoles } from '../../src/styles/page-roles.stylex'
import { region } from '../../src/styles/regions'
import { brands } from '../../src/styles/theme-catalog'
import { themes } from '../../src/styles/themes.stylex'

// `region()` (docs/color-regions.md): a tint or solid ground stands on its
// brand's scale, so the type requires `brand` there; a page region names
// nothing, or any of gray, brand and mode. Every stock module, `themes` and an
// app's own `{ light, dark, system }` are bundles it takes; a colored ground
// takes only a brand that carries a scale.

export const root = region({ gray: themes, brand: blue })
export const page = region({})
export const tint = region({ ground: 'tint', brand: blue })
export const solid = region({
	ground: 'solid',
	brand: blue,
	gray: slate,
	mode: 'dark',
})

// @ts-expect-error a tint ground needs its brand
export const tintAlone = region({ ground: 'tint' })
// @ts-expect-error a solid ground needs its brand, a gray is not one
export const solidOnGray = region({ ground: 'solid', gray: slate })
// @ts-expect-error a brand id is not a module
export const byId = region({ ground: 'solid', brand: 'blue' })
// @ts-expect-error a gray bundle has no scale to stand on (it rendered transparent)
export const solidOnThemes = region({ ground: 'solid', brand: themes })
// @ts-expect-error FF's brand has no scale either
export const tintOnDefault = region({ ground: 'tint', brand: brands.default })
// A palette module, or an app's own scale bundles written the same way.
export const own = region({
	ground: 'tint',
	brand: {
		light: [blue.scaleLight, brandRoles, ...pageRoles] as const,
		dark: [blue.scaleDark, brandRoles, ...pageRoles] as const,
		system: [blue.scaleSystem, brandRoles, ...pageRoles] as const,
	},
})
