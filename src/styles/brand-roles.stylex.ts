import * as stylex from '@stylexjs/stylex'

import { brandPalette, brandScale, palette } from './tokens.stylex'

// The mapping from a brand's 12-step `brandScale` onto the page's brand roles
// (`brandPalette`, which `pageRoles` maps `brand` onto). Every stock brand
// (brands/<id>.stylex.ts) pairs its scale with it, and an app supplies its own
// scale and reuses it: `stylex.props(myScaleLight, brandRoles, ...pageRoles)`.

/**
 * The brand roles on the scale, Radix Themes' step usage. Declared beside the
 * scale theme (never above it), so the references resolve to that scale.
 */
export const brandRoles = stylex.createTheme(brandPalette, {
	accent: brandScale.step9,
	accentForeground: brandScale.contrast,
	controlOn: brandScale.step9,
	controlOnHover: brandScale.step10,
	controlOnForeground: '#FFFFFF',
	focusRing: brandScale.step8,
	primary: brandScale.step9,
	primaryHover: brandScale.step10,
	primaryForeground: brandScale.contrast,
	soft: brandScale.alpha3,
	softActive: brandScale.alpha4,
	text: brandScale.step11,
	border: brandScale.alpha8,
})

/**
 * Signage roles: the scale fills only what carries a label (Button `primary`,
 * the accent), the way a road sign uses its one color; every control state
 * (a Switch track, a Radio dot, a Tabs indicator, focus rings) is the page's
 * ink and the soft highlights (selection, menu hover) stay neutral, so the
 * scale's color appears once per screen. The `signage` brand pairs Radix
 * yellow with it (brands/signage.stylex.ts); an app pairs its own scale the
 * same way it would with `brandRoles`.
 */
export const signageRoles = stylex.createTheme(brandPalette, {
	accent: brandScale.step9,
	accentForeground: brandScale.contrast,
	controlOn: palette.foreground,
	controlOnHover: `color-mix(in oklab, ${palette.foreground} 90%, ${palette.background})`,
	controlOnForeground: palette.background,
	focusRing: palette.foreground,
	primary: brandScale.step9,
	primaryHover: brandScale.step10,
	primaryForeground: brandScale.contrast,
	soft: palette.hover,
	softActive: palette.active,
	text: brandScale.step11,
	border: brandScale.alpha8,
})
