import * as stylex from '@stylexjs/stylex'

import { brand, brandPalette, colors, palette } from './tokens.stylex'

// The page ground's roles: `colors` and `brand` read the nearest `palette` and
// `brandPalette` (docs/color-regions.md). Every stock mode, gray and brand
// bundle carries them, so the page reads its palettes; a popup root or an
// opaque card applies them on its own element and returns to the page from
// any ground (a tint or solid region, `@celados/glaze/tokens/regions`). The
// values resolve where the theme sits: the palette that element inherits.

/** `colors` ← `palette`, key by key. */
export const pageColors = stylex.createTheme(colors, {
	scheme: palette.scheme,
	background: palette.background,
	foreground: palette.foreground,
	card: palette.card,
	cardForeground: palette.cardForeground,
	muted: palette.muted,
	mutedForeground: palette.mutedForeground,
	accent: palette.accent,
	accentForeground: palette.accentForeground,
	selected: palette.selected,
	borderStrong: palette.borderStrong,
	border: palette.border,
	ring: palette.ring,
	input: palette.input,
	overlay: palette.overlay,
	overlayInk: palette.overlayInk,
	hover: palette.hover,
	active: palette.active,
	tint: palette.tint,
	tintHover: palette.tintHover,
	scrim: palette.scrim,
	checkerA: palette.checkerA,
	checkerB: palette.checkerB,
	accentTint: palette.accentTint,
	selectedFill: palette.selectedFill,
})

/**
 * `brand` ← `brandPalette`, key by key. `mark*`, `primaryActive` and
 * `controlOff*` are region-only roles: left out, they take the group's unset
 * default here.
 */
export const pageBrand = stylex.createTheme(brand, {
	accent: brandPalette.accent,
	accentForeground: brandPalette.accentForeground,
	controlOn: brandPalette.controlOn,
	controlOnHover: brandPalette.controlOnHover,
	controlOnForeground: brandPalette.controlOnForeground,
	focusRing: brandPalette.focusRing,
	primary: brandPalette.primary,
	primaryHover: brandPalette.primaryHover,
	primaryForeground: brandPalette.primaryForeground,
	soft: brandPalette.soft,
	softActive: brandPalette.softActive,
	text: brandPalette.text,
	border: brandPalette.border,
})

/** The page ground: one role theme for `colors`, one for `brand`. */
export const pageRoles = [pageColors, pageBrand]
