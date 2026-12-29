import * as stylex from '@stylexjs/stylex'

import { scaling, shape } from './tokens.stylex'

// `n` px at the current scaling (tokens.stylex.ts `scaling`); 100% is exactly `n`px.
const px = (n: number) => `calc(${n}*${scaling.unit})`

// Corner radius themes. Components with a `shape` pin reach all of them
// (theme-names.ts), so they share one small module.

/** Rounded corners (FF shapeMap.rounded) — the default. */
export const rounded = stylex.createTheme(shape, {
	item: px(8),
	bg: px(8),
	focusRing: px(10),
	merged: px(8),
	container: px(12),
	button: px(8),
	input: px(8),
	menuItem: px(8),
	menuFocusRing: px(10),
	menuContainer: px(12),
	small: px(6),
	fieldButton: px(6),
	chip: px(6),
	chipRemove: px(4),
	panel: px(16),
	sheet: px(24),
	mark: px(4),
	kbd: px(2),
	round: 'calc(infinity * 1px)',
})

/** Pill corners (FF shapeMap.pill). Menus keep their rounded radii. */
export const pill = stylex.createTheme(shape, {
	item: px(20),
	bg: px(20),
	focusRing: px(22),
	merged: px(16),
	container: px(24),
	button: px(20),
	input: px(20),
	menuItem: px(8),
	menuFocusRing: px(10),
	menuContainer: px(12),
	small: px(12),
	fieldButton: 'calc(infinity * 1px)',
	chip: 'calc(infinity * 1px)',
	chipRemove: 'calc(infinity * 1px)',
	panel: px(28),
	sheet: px(32),
	// Inline marks and keycaps keep their rounded radii (FF has no pill role).
	mark: px(4),
	kbd: px(2),
	round: 'calc(infinity * 1px)',
})

/**
 * Sharp corners (FF shapeMap.sharp): every radius 1px, not 0, so edges still
 * anti-alias softly; focus rings 3px (item + 2). Menus follow the rest (FF caps
 * popups at rounded under pill, but a sharp UI gets sharp menus), and the
 * full-radius parts (`round`: switch, slider and color-picker thumbs, carousel
 * dots, the checkbox corner) go fully square.
 */
export const sharp = stylex.createTheme(shape, {
	item: px(1),
	bg: px(1),
	focusRing: px(3),
	merged: px(1),
	container: px(1),
	button: px(1),
	input: px(1),
	menuItem: px(1),
	menuFocusRing: px(3),
	menuContainer: px(1),
	small: px(1),
	fieldButton: px(1),
	chip: px(1),
	chipRemove: px(1),
	panel: px(1),
	sheet: px(1),
	mark: px(1),
	kbd: px(1),
	round: '0px',
})

// Radius levels (Radix Themes' radius scale) relative to FF rounded, the
// `medium` of the ladder: none 0x, small 0.75x, large 1.5x of every rounded
// role, menus included (FF's menu opt-out is specific to pill). Focus rings sit
// 2px outside their item, so they stay `item + 2px` rather than scaling (and 0
// with square items). Rounded has no full-radius role, so nothing needs pinning
// to a capsule; full-radius parts (dots, thumbs, avatars, switches) are
// literals outside the ladder. Pill and sharp stay FF's own themes.
// scripts/foundation-tokens.test.mjs checks every value against rounded.

/** No corners: every role 0 (Radix `none`). */
export const shapeNone = stylex.createTheme(shape, {
	item: '0px',
	bg: '0px',
	focusRing: '0px',
	merged: '0px',
	container: '0px',
	button: '0px',
	input: '0px',
	menuItem: '0px',
	menuFocusRing: '0px',
	menuContainer: '0px',
	small: '0px',
	fieldButton: '0px',
	chip: '0px',
	chipRemove: '0px',
	panel: '0px',
	sheet: '0px',
	mark: '0px',
	kbd: '0px',
	round: 'calc(infinity * 1px)',
})

/** Tighter corners: 0.75x rounded (Radix `small`). */
export const shapeSmall = stylex.createTheme(shape, {
	item: px(6),
	bg: px(6),
	focusRing: px(8),
	merged: px(6),
	container: px(9),
	button: px(6),
	input: px(6),
	menuItem: px(6),
	menuFocusRing: px(8),
	menuContainer: px(9),
	small: px(4.5),
	fieldButton: px(4.5),
	chip: px(4.5),
	chipRemove: px(3),
	panel: px(12),
	sheet: px(18),
	mark: px(3),
	kbd: px(1.5),
	round: 'calc(infinity * 1px)',
})

/** Softer corners: 1.5x rounded (Radix `large`). */
export const shapeLarge = stylex.createTheme(shape, {
	item: px(12),
	bg: px(12),
	focusRing: px(14),
	merged: px(12),
	container: px(18),
	button: px(12),
	input: px(12),
	menuItem: px(12),
	menuFocusRing: px(14),
	menuContainer: px(18),
	small: px(9),
	fieldButton: px(9),
	chip: px(9),
	chipRemove: px(6),
	panel: px(24),
	sheet: px(36),
	mark: px(6),
	kbd: px(3),
	round: 'calc(infinity * 1px)',
})

/**
 * Radius levels, by Radix name plus FF's pill and sharp: spread one into a
 * region (`stylex.attrs(...themes.light, ...shapes.small)`). `rounded` is the
 * default.
 */
export const shapes = {
	none: [shapeNone],
	small: [shapeSmall],
	rounded: [rounded],
	large: [shapeLarge],
	pill: [pill],
	sharp: [sharp],
}
export type ShapeId = keyof typeof shapes
