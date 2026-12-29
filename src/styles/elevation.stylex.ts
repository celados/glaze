import * as stylex from '@stylexjs/stylex'

import { systemShadows } from './system-shadows.stylex'
import { layer, shadows, surfaces } from './tokens.stylex'

// Elevation shared by every mode bundle (themes.stylex.ts, grays/<id>.stylex.ts):
// the light and dark shadow ladders (`systemShadows`, generated, is both) and
// the surface scopes. Its own module so an app that brings its own colors pays
// for these and not for the stock neutrals.

export const lightShadows = stylex.createTheme(shadows, {
	color: 'rgb(0 0 0 / 0.06)',
	shadow1: '0 0 0 1px rgb(0 0 0 / 0.06)',
	shadow2: '0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06)',
	shadow3:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06)',
	shadow4:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06)',
	shadow5:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06)',
	shadow6:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06), 0 24px 24px -12px rgb(0 0 0 / 0.06)',
	shadow7:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06), 0 24px 24px -12px rgb(0 0 0 / 0.06), 0 48px 48px -24px rgb(0 0 0 / 0.06)',
	shadow8:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06), 0 24px 24px -12px rgb(0 0 0 / 0.06), 0 48px 48px -24px rgb(0 0 0 / 0.06), 0 96px 96px -48px rgb(0 0 0 / 0.06)',
	shadow2Inset:
		'inset 0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06)',
	shadow3Inset:
		'inset 0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06)',
	indicator: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
})

// Dark recipe: inset top highlight + inset ring + outer ring + stacked drops.
export const darkShadows = stylex.createTheme(shadows, {
	color: 'rgb(0 0 0 / 0.06)',
	shadow1: 'inset 0 0 0 1px rgba(255,255,255,0.02)',
	shadow2:
		'inset 0 1px 0 0 rgba(255,255,255,0.01), inset 0 0 0 1px rgba(255,255,255,0.02), 0 1px 1px -0.5px rgba(0,0,0,0.18)',
	shadow3:
		'inset 0 1px 0 0 rgba(255,255,255,0.02), inset 0 0 0 1px rgba(255,255,255,0.02), 0 0 0 1px rgba(0,0,0,0.12), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18)',
	shadow4:
		'inset 0 1px 0 0 rgba(255,255,255,0.02), inset 0 0 0 1px rgba(255,255,255,0.04), 0 0 0 1px rgba(0,0,0,0.14), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18), 0 6px 6px -3px rgba(0,0,0,0.18)',
	shadow5:
		'inset 0 1px 0 0 rgba(255,255,255,0.04), inset 0 0 0 1px rgba(255,255,255,0.04), 0 0 0 1px rgba(0,0,0,0.16), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18), 0 6px 6px -3px rgba(0,0,0,0.18), 0 12px 12px -6px rgba(0,0,0,0.18)',
	shadow6:
		'inset 0 1px 0 0 rgba(255,255,255,0.04), inset 0 0 0 1px rgba(255,255,255,0.06), 0 0 0 1px rgba(0,0,0,0.18), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18), 0 6px 6px -3px rgba(0,0,0,0.18), 0 12px 12px -6px rgba(0,0,0,0.18), 0 24px 24px -12px rgba(0,0,0,0.18)',
	shadow7:
		'inset 0 1px 0 0 rgba(255,255,255,0.06), inset 0 0 0 1px rgba(255,255,255,0.06), 0 0 0 1px rgba(0,0,0,0.20), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18), 0 6px 6px -3px rgba(0,0,0,0.18), 0 12px 12px -6px rgba(0,0,0,0.18), 0 24px 24px -12px rgba(0,0,0,0.18), 0 48px 48px -24px rgba(0,0,0,0.18)',
	shadow8:
		'inset 0 1px 0 0 rgba(255,255,255,0.06), inset 0 0 0 1px rgba(255,255,255,0.06), 0 0 0 1px rgba(0,0,0,0.22), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18), 0 6px 6px -3px rgba(0,0,0,0.18), 0 12px 12px -6px rgba(0,0,0,0.18), 0 24px 24px -12px rgba(0,0,0,0.18), 0 48px 48px -24px rgba(0,0,0,0.18), 0 96px 96px -48px rgba(0,0,0,0.18)',
	// Dark recipes already draw their ring inset.
	shadow2Inset:
		'inset 0 1px 0 0 rgba(255,255,255,0.01), inset 0 0 0 1px rgba(255,255,255,0.02), 0 1px 1px -0.5px rgba(0,0,0,0.18)',
	shadow3Inset:
		'inset 0 1px 0 0 rgba(255,255,255,0.02), inset 0 0 0 1px rgba(255,255,255,0.02), 0 0 0 1px rgba(0,0,0,0.12), 0 1px 1px -0.5px rgba(0,0,0,0.18), 0 3px 3px -1.5px rgba(0,0,0,0.18)',
	indicator:
		'inset 0 0 0 1px rgb(255 255 255 / 0.15), 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
})

export { systemShadows }

// Surface scopes: apply surfaceScope[n] to a region whose own surface is
// level n; raised roles then resolve to min(n + offset, 8).
export const onSurface1 = stylex.createTheme(layer, {
	raised: surfaces.surface2,
	popover: surfaces.surface3,
	dialog: surfaces.surface5,
	indicator: surfaces.surface4,
})
export const onSurface2 = stylex.createTheme(layer, {
	raised: surfaces.surface3,
	popover: surfaces.surface4,
	dialog: surfaces.surface6,
	indicator: surfaces.surface5,
})
export const onSurface3 = stylex.createTheme(layer, {
	raised: surfaces.surface4,
	popover: surfaces.surface5,
	dialog: surfaces.surface7,
	indicator: surfaces.surface6,
})
export const onSurface4 = stylex.createTheme(layer, {
	raised: surfaces.surface5,
	popover: surfaces.surface6,
	dialog: surfaces.surface8,
	indicator: surfaces.surface7,
})
export const onSurface5 = stylex.createTheme(layer, {
	raised: surfaces.surface6,
	popover: surfaces.surface7,
	dialog: surfaces.surface8,
	indicator: surfaces.surface8,
})
export const onSurface6 = stylex.createTheme(layer, {
	raised: surfaces.surface7,
	popover: surfaces.surface8,
	dialog: surfaces.surface8,
	indicator: surfaces.surface8,
})
export const onSurface7 = stylex.createTheme(layer, {
	raised: surfaces.surface8,
	popover: surfaces.surface8,
	dialog: surfaces.surface8,
	indicator: surfaces.surface8,
})
export const onSurface8 = stylex.createTheme(layer, {
	raised: surfaces.surface8,
	popover: surfaces.surface8,
	dialog: surfaces.surface8,
	indicator: surfaces.surface8,
})
export const surfaceScope = {
	1: onSurface1,
	2: onSurface2,
	3: onSurface3,
	4: onSurface4,
	5: onSurface5,
	6: onSurface6,
	7: onSurface7,
	8: onSurface8,
} as const
