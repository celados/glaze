import type { BrandId, GrayId } from '../src/styles/theme-catalog'
import type { ShapeName, SizeName } from '../src/styles/theme-names'

import { brandSwatches, graySwatches } from './brand-swatches'

/**
 * Toolbar state shared by every story. Values travel in the preview URL as
 * `globals=theme:dark;shape:pill;…`.
 */
/** Radix scaling in percent; no `%` because Storybook URL globals reject it. */
export type ScalingName = '90' | '95' | '100' | '105' | '110'

export type GlazeGlobals = {
	/** `system` follows the viewer's `prefers-color-scheme` (`resolveTheme`). */
	theme: 'system' | 'light' | 'dark'
	shape: ShapeName
	size: SizeName
	/** Radix scaling: one factor over space, type, radius and density. */
	scaling: ScalingName
	brand: BrandId
	/** The neutral ladder: FF's `neutral`, or a Radix-tinted gray. */
	gray: GrayId
	/** `custom`: the app-level custom theme of #29 (non-Fluid stories). */
	preset: 'stock' | 'custom'
	/**
	 * Motion tempo: `5` slows every motion tier 5× through the motion tokens
	 * (.storybook/motion-tempo.stylex.ts), for reviewing motion and for frame
	 * tests that must not depend on the display's refresh rate.
	 */
	tempo: '1' | '5'
}

export const initialGlobals: GlazeGlobals = {
	theme: 'light',
	shape: 'rounded',
	size: 'default',
	scaling: '100',
	brand: 'default',
	gray: 'neutral',
	preset: 'stock',
	tempo: '1',
}

/** Per-story link to the fixture scenario (`parameters.fluid`). */
export type FluidParameters = {
	case: string
	mode: string
}

export function readGlobals(raw: Record<string, unknown>): GlazeGlobals {
	const pick = <K extends keyof GlazeGlobals>(key: K) =>
		(raw[key] as GlazeGlobals[K] | undefined) ?? initialGlobals[key]
	return {
		theme: pick('theme'),
		shape: pick('shape'),
		size: pick('size'),
		scaling: pick('scaling'),
		brand: pick('brand'),
		gray: pick('gray'),
		preset: pick('preset'),
		tempo: pick('tempo'),
	}
}

/**
 * The stock brand and gray ids, in `brands` / `grays` order, with their swatch
 * colors (generated, plain data: the manager's customizer imports no StyleX).
 * The checks below keep them in step with the themes.
 */
export const brandIds = Object.keys(
	brandSwatches,
) as (keyof typeof brandSwatches)[]
export const grayIds = Object.keys(
	graySwatches,
) as (keyof typeof graySwatches)[]
const allBrands: [BrandId] extends [keyof typeof brandSwatches]
	? [keyof typeof brandSwatches] extends [BrandId]
		? true
		: false
	: false = true
const allGrays: [GrayId] extends [keyof typeof graySwatches]
	? [keyof typeof graySwatches] extends [GrayId]
		? true
		: false
	: false = true
void allBrands
void allGrays

/** `system` resolved against the viewer's color scheme. */
export function resolveTheme(
	theme: GlazeGlobals['theme'],
	prefersDark: boolean,
): 'light' | 'dark' {
	if (theme === 'system') return prefersDark ? 'dark' : 'light'
	return theme
}

/** A module namespace name for a theme id (`blood-orange` -> `bloodOrange`). */
const binding = (id: string) => id.replace(/-(\w)/g, (_, c) => c.toUpperCase())

/**
 * The app-side root theme for the current choices, ready to paste. It imports
 * each chosen theme's own module, so the app's stylesheet carries only these
 * (StyleX emits every theme of each module it reaches).
 */
export function themeSnippet(globals: GlazeGlobals) {
	const system = globals.theme === 'system'
	const neutral = globals.gray === 'neutral'
	const stockBrand = globals.brand === 'default'
	const modes = neutral ? 'themes' : binding(globals.gray)
	const brand = binding(globals.brand)
	const pick = (bundle: string) =>
		system
			? `...(prefersDark ? ${bundle}.dark : ${bundle}.light)`
			: `...${bundle}.${globals.theme}`
	const defaults = [neutral && 'themes', stockBrand && 'brandDefault'].filter(
		Boolean,
	)
	const lines = [
		"import * as stylex from '@stylexjs/stylex'",
		"import { colors } from '@celados/glaze/tokens.stylex'",
		...(defaults.length
			? [
					`import { ${defaults.join(', ')} } from '@celados/glaze/tokens/themes.stylex'`,
				]
			: []),
		...(neutral
			? []
			: [
					`import * as ${modes} from '@celados/glaze/tokens/grays/${globals.gray}.stylex'`,
				]),
		...(stockBrand
			? []
			: [
					`import * as ${brand} from '@celados/glaze/tokens/brands/${globals.brand}.stylex'`,
				]),
		"import { shapes } from '@celados/glaze/tokens/shapes.stylex'",
		"import { sizes } from '@celados/glaze/tokens/sizes.stylex'",
		...(globals.scaling === '100'
			? []
			: ["import { scalings } from '@celados/glaze/tokens/scaling.stylex'"]),
		'',
	]
	if (globals.preset === 'custom')
		lines.push(
			'// Custom preset (font, status colors, its own brand scale with brandRoles):',
			'// restate whole groups, see',
			'// https://github.com/celados/glaze/blob/main/.storybook/custom-theme.stylex.ts',
		)
	lines.push(
		'const page = stylex.create({ root: { colorScheme: colors.scheme } })',
		'',
		'// On <html>, so portaled popups inherit it:',
		'const root = stylex.props(',
		`\t${pick(modes)},`,
		stockBrand ? '\t...brandDefault,' : `\t${pick(brand)},`,
		`\t...shapes.${globals.shape},`,
		`\t...sizes.${globals.size},`,
		...(globals.scaling === '100'
			? []
			: [`\t...scalings['${globals.scaling}%'],`]),
		'\tpage.root,',
		')',
	)
	return lines.join('\n')
}
