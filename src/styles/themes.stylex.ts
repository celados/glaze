import * as stylex from '@stylexjs/stylex'

import {
	darkShadows,
	lightShadows,
	onSurface1,
	systemShadows,
} from './elevation.stylex'
import { pageRoles } from './page-roles.stylex'
import { statusDark, statusLight, statusSystem } from './status-themes.stylex'
import { systemPalette, systemSurfaces } from './system-themes.stylex'
import { brandPalette, palette, surfaces } from './tokens.stylex'

// The default theme module: FF's neutral modes and its own brand. StyleX emits
// every createTheme of each module an app's graph reaches, used or not, so the
// stock catalogue is split by group and each module costs only its own CSS:
// elevation.stylex.ts (shadows and surface scopes, shared by every mode),
// status-themes.stylex.ts (the status scales, generated; every mode bundle
// carries them),
// brand-roles.stylex.ts, shapes.stylex.ts, sizes.stylex.ts, one module per
// brand (brands/<id>.stylex.ts) and per tinted gray (grays/<id>.stylex.ts),
// both generated. theme-catalog.ts gathers them all for pickers (Storybook,
// the studio example) and is the one module that pays for everything.
// Every theme restates its whole group (scripts/foundation-tokens.test.mjs).
// Two createTheme of the same var group on one element have no defined winner:
// keep mode, brand, shape, size and surface scope as separate groups, and make
// an app's color palette replace (restate) the mode palette theme rather than
// stack on it. The mode and brand themes write the page's values (`palette`,
// `brandPalette`); every bundle carries `pageRoles`, which maps the roles
// components read (`colors`, `brand`) onto them (docs/color-regions.md).

export const lightPalette = stylex.createTheme(palette, {
	scheme: 'light',
	background: '#FAFAFA',
	foreground: '#171717',
	card: '#FFFFFF',
	cardForeground: '#171717',
	muted: '#F4F4F5',
	mutedForeground: '#737373',
	accent: '#E5E5E5',
	accentForeground: '#171717',
	selected: '#D4D4D4',
	borderStrong: 'oklch(70.8% 0 0)',
	border: 'color-mix(in oklab, #171717 12%, transparent)',
	ring: '#E5E5E5',
	input: '#E5E5E5',
	overlay: '0 0 0',
	overlayInk: '#000000',
	hover: 'rgb(0 0 0 / 0.04)',
	active: 'rgb(0 0 0 / 0.07)',
	tint: 'rgb(0 0 0 / 0.08)',
	tintHover: 'rgb(0 0 0 / 0.065)',
	scrim: 'rgb(0 0 0 / 0.4)',
	checkerA: '#bbbbbb',
	checkerB: '#ffffff',
	accentTint: 'color-mix(in oklab, #E5E5E5 20%, transparent)',
	selectedFill: 'color-mix(in oklab, #D4D4D4 50%, transparent)',
})

export const darkPalette = stylex.createTheme(palette, {
	scheme: 'dark',
	background: '#171717',
	foreground: '#F5F5F5',
	card: '#252525',
	cardForeground: '#F5F5F5',
	muted: '#1E1E1E',
	mutedForeground: '#A3A3A3',
	accent: '#525252',
	accentForeground: '#F5F5F5',
	selected: '#525252',
	borderStrong: 'oklch(55.6% 0 0)',
	border: 'color-mix(in oklab, #F5F5F5 12%, transparent)',
	ring: '#404040',
	input: '#404040',
	overlay: '255 255 255',
	overlayInk: '#FFFFFF',
	hover: 'rgb(255 255 255 / 0.06)',
	active: 'rgb(255 255 255 / 0.1)',
	tint: 'rgb(255 255 255 / 0.25)',
	tintHover: 'rgb(255 255 255 / 0.2)',
	scrim: 'rgb(0 0 0 / 0.8)',
	checkerA: '#1f1f1f',
	checkerB: '#2a2a2a',
	accentTint: 'color-mix(in oklab, #525252 12%, transparent)',
	selectedFill: 'color-mix(in oklab, #525252 40%, transparent)',
})

export const lightSurfaces = stylex.createTheme(surfaces, {
	surface1: '#FAFAFA',
	surface2: '#FCFCFC',
	surface3: '#FFFFFF',
	surface4: '#FFFFFF',
	surface5: '#FFFFFF',
	surface6: '#FFFFFF',
	surface7: '#FFFFFF',
	surface8: '#FFFFFF',
})

// Dark: additive white-opacity ladder over #171717.
export const darkSurfaces = stylex.createTheme(surfaces, {
	surface1: '#171717',
	surface2: '#1E1E1E',
	surface3: '#252525',
	surface4: '#2C2C2C',
	surface5: '#333333',
	surface6: '#3A3A3A',
	surface7: '#414141',
	surface8: '#484848',
})

/**
 * FF's own brand palette: one accent, #6B97FF (FF's `--fluid-accent`), carries
 * the switch track, the focus rings and the drop, swatch and copy highlights;
 * the rest are derived from it, so restating `accent` alone recolors them all
 * (`createTheme(brandPalette, { ...restate it, accent: '#E5484D' })` with
 * `pageRoles` beside it). The "on" hover is the accent mixed with 8% black.
 * Hover and selected highlights stay neutral. The scale stays unset and so do
 * the roles that fall back to FF's neutrals. Applied through `brandDefault`.
 */
const brandDefaultPalette = stylex.createTheme(brandPalette, {
	accent: '#6B97FF',
	// FF's ink, not white: 6.4:1 on the accent (white reads 2.8:1).
	accentForeground: '#171717',
	controlOn: brandPalette.accent,
	controlOnHover: `color-mix(in oklab, ${brandPalette.accent}, black 8%)`,
	controlOnForeground: '#FFFFFF',
	focusRing: brandPalette.accent,
	primary: 'initial',
	primaryHover: 'initial',
	primaryForeground: 'initial',
	soft: 'initial',
	softActive: 'initial',
	text: 'initial',
	border: 'initial',
})

/**
 * FF's brand, a bundle like a stock brand module's `light` / `dark` / `system`
 * (one for every mode): the palette with `pageRoles` beside it, so applied
 * anywhere, under another brand or region too, the brand roles there map onto
 * it. Every other brand is a Radix accent scale plus `brandRoles`
 * (brands/<id>.stylex.ts). `stylex.props(...themes.light, ...brandDefault)`.
 */
export const brandDefault = [brandDefaultPalette, ...pageRoles]

/**
 * Region-level mode bundles. Spread into stylex.props/props on the document
 * root (portals render under <body>) or on any subtree:
 * `stylex.props(...themes.dark, ...violet.dark, ...sizes.compact)` with `import *
 * as violet from '@celados/glaze/tokens/brands/violet.stylex'`. A mode swaps
 * colors, surfaces and the structurally different shadow ladder together; the
 * light bundle restates the defaults so a nested region can switch back.
 *
 * `system` is both modes at once (system-themes.stylex.ts, generated): every
 * value is light-dark(<light>, <dark>), so the region follows its
 * `color-scheme` — the OS with `color-scheme: light dark`, or the literal
 * `light` / `dark` a theme switcher (next-themes) sets on <html> before paint —
 * with no mode class to swap. Its `scheme` is unset: the application owns
 * `color-scheme`, and components inherit it.
 */
export const themes = {
	light: [
		lightPalette,
		...pageRoles,
		lightSurfaces,
		lightShadows,
		onSurface1,
		...statusLight,
	],
	dark: [
		darkPalette,
		...pageRoles,
		darkSurfaces,
		darkShadows,
		onSurface1,
		...statusDark,
	],
	system: [
		systemPalette,
		...pageRoles,
		systemSurfaces,
		systemShadows,
		onSurface1,
		...statusSystem,
	],
}

export { systemPalette, systemSurfaces }
