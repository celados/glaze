import type { StyleXStyles, Theme } from '@stylexjs/stylex'

import {
	brandHighContrast,
	dangerColor,
	dangerHighContrast,
	grayColor,
	infoColor,
	infoHighContrast,
	successColor,
	successHighContrast,
	warningColor,
	warningHighContrast,
} from './color.stylex'
import { pageColors } from './page-roles.stylex'

// The per-component `color` and `highContrast` every accent-capable component
// shares (Radix Themes' per-component accent). Components call
// `colorStyles` and spread the result into their own `stylex.props` on the
// component root, before `styles`.

/** A status color of the app's mode bundle (`status-themes.stylex.ts`). */
export type StatusColor = 'danger' | 'success' | 'warning' | 'info'

/**
 * A brand bundle the app imported (`blue.system` from
 * `@celados/glaze/tokens/brands/blue.stylex`, or its `light` / `dark` variant
 * of the active mode): a theme value, never an id, so naming a color imports
 * only that brand's CSS.
 */
// oxlint-disable-next-line typescript/no-explicit-any -- any var group
export type ColorBundle = Theme<any> | readonly Theme<any>[]

/**
 * The accent of one component: a status (`'danger'`, `'success'`, `'warning'`,
 * `'info'`), `'gray'` (ink, FF's own look: an ink button beside brand buttons),
 * or a brand bundle. Omitted, the component follows the region's brand.
 */
export type Color = StatusColor | 'gray' | ColorBundle

/**
 * Whether `color` names an accent the tinted looks (Badge, an Avatar tile) mix
 * from `brand.primary`; unset and `'gray'` keep FF's neutral tile.
 */
export const isTinted = (
	color: Color | undefined,
): color is Exclude<Color, 'gray'> => color !== undefined && color !== 'gray'

/**
 * FF's tone names (Banner `status`, Toast `tone`) on the status colors: `error`
 * is `danger`.
 */
export const toneColors = {
	info: 'info',
	success: 'success',
	warning: 'warning',
	error: 'danger',
} as const satisfies Record<string, StatusColor>

const status = {
	danger: [dangerColor, dangerHighContrast],
	success: [successColor, successHighContrast],
	warning: [warningColor, warningHighContrast],
	info: [infoColor, infoHighContrast],
} as const

/**
 * The themes that put `color` (and `highContrast`: Radix's step-12 solid fill
 * with step-1 text, step-12 text) on one element. With `color` unset the
 * component keeps the region's brand (high contrast, that brand's step 12).
 * A `color` is a page-ground feature: the component reads the page's neutral
 * roles too (`pageColors`; a brand bundle carries `pageRoles`), so inside a
 * tint or solid region it looks as it does on the page.
 */
export function colorStyles(
	color: Color | undefined,
	highContrast?: boolean,
): StyleXStyles[] {
	// The themes are objects StyleX merges by variable group, like a style.
	const themes = (list: readonly unknown[]) => list as StyleXStyles[]
	if (color === undefined)
		return highContrast ? themes([brandHighContrast]) : []
	if (color === 'gray') return themes([pageColors, grayColor])
	if (typeof color === 'string')
		return themes([pageColors, status[color][highContrast ? 1 : 0]])
	const bundle = Array.isArray(color) ? color : [color]
	return themes(highContrast ? [...bundle, brandHighContrast] : bundle)
}
