import * as stylex from '@stylexjs/stylex'

import { scaling, spacing, typography } from './tokens.stylex'

// Scaling themes (Radix Themes' scaling, 90 to 110%). One factor multiplies
// space, type, radius and the `size` density group together: they are all
// written `calc(<n> * scaling.unit)`, so a level only sets the unit. Components
// do not import this module, and an app pays for the five levels (a few hundred
// bytes) only if it does.

// `n` px at the current scaling (tokens.stylex.ts `scaling`).
const px = (n: number) => `calc(${n}*${scaling.unit})`

export const scale90 = stylex.createTheme(scaling, { unit: '0.9px' })
export const scale95 = stylex.createTheme(scaling, { unit: '0.95px' })
export const scale100 = stylex.createTheme(scaling, { unit: '1px' })
export const scale105 = stylex.createTheme(scaling, { unit: '1.05px' })
export const scale110 = stylex.createTheme(scaling, { unit: '1.1px' })

// A custom property resolves `var()` where it is declared and children inherit
// the result, so a level applied on a nested region must re-declare what reads
// the unit. These two restate the space and type ladders for such a region;
// `sizes` and `shapes` bundles are the app's to spread again beside it (they
// are different themes per density and radius, and one element can carry only
// one theme of a group).
export const rescaleSpacing = stylex.createTheme(spacing, {
	space1: px(4),
	space2: px(8),
	space3: px(12),
	space4: px(16),
	space5: px(24),
	space6: px(32),
	space7: px(40),
	space8: px(48),
	space9: px(64),
})

export const rescaleTypography = stylex.createTheme(typography, {
	fontSize1: px(10),
	fontSize2: px(11),
	fontSize3: px(12),
	fontSize4: px(13),
	fontSize5: px(14),
	fontSize6: px(16),
	fontSize7: px(20),
	fontSize8: px(28),
	fontSize9: px(60),
	lineHeight1: px(12),
	lineHeight2: px(14),
	lineHeight3: px(16),
	lineHeight4: px(20),
	lineHeight5: px(20),
	lineHeight6: px(22),
	lineHeight7: px(28),
	lineHeight8: px(34),
	lineHeight9: px(60),
	letterSpacing1: '0.0025em',
	letterSpacing2: '0.0025em',
	letterSpacing3: '0.0025em',
	letterSpacing4: '0em',
	letterSpacing5: '0em',
	letterSpacing6: '0em',
	letterSpacing7: '-0.005em',
	letterSpacing8: '-0.0075em',
	letterSpacing9: '-0.025em',
})

/**
 * Scaling levels, by Radix's names: spread one into the root beside the mode,
 * density and radius bundles (`stylex.props(...themes.light,
 * ...scalings['110%'])`). `100%` is the default and equals applying nothing.
 */
export const scalings = {
	'90%': [scale90, rescaleSpacing, rescaleTypography],
	'95%': [scale95, rescaleSpacing, rescaleTypography],
	'100%': [scale100, rescaleSpacing, rescaleTypography],
	'105%': [scale105, rescaleSpacing, rescaleTypography],
	'110%': [scale110, rescaleSpacing, rescaleTypography],
}
export type ScalingId = keyof typeof scalings
