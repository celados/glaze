import * as stylex from '@stylexjs/stylex'

import { ground } from './ground.stylex'
import { brand, brandScale, colors, palette } from './tokens.stylex'

// The grounds of a colored region (docs/color-regions.md, "Grounds"): one role
// theme for `colors`, one for `brand` and one for the Card fill, each mapping
// the roles components read onto the region brand's `brandScale` (its steps
// and the ground pairs generated under a contrast proof, src/palette/ground.js).
// `region()` (regions.ts) puts them on the region's element after the brand's
// scale, so every reference resolves to that scale. Keys a ground leaves to
// the page (scrims, the checkerboard) read the nearest `palette`.
//
// The rule (settled in docs/color-regions.md):
// - Text reads the ground's ink: `onTint` / `onSolid`, muted `onTintMuted` /
//   `onSolidMuted` (≥ 4.5:1 on the ground and on its surfaces).
// - A fill that carries a label (`primary`: Button primary, a selected day) is
//   a proven pair. On `tint`, `solid` with `onSolid` on it; hovered and
//   pressed, `solid` moves toward `solidShade`, away from the label. On
//   `solid`, the ink with `solid` (moved toward `solidShade`) on it; hovered
//   and pressed, the ink moves toward `solid`, which its deeper label allows.
// - The off Switch is an outline of the ink with an ink thumb.
// - A mark identified by its shape alone (`controlOn*`, `mark*`: the Switch
//   track, a checked Checkbox or Radio, a Progress bar) and the focus ring are
//   ink on ground: the ground's ink, with the ground's color on it.
// - On `solid`, surfaces and tints move `solid` toward `solidShade`, away from
//   the ink, so the inks only read better on them.

const shaded = (amount: string) =>
	`color-mix(in oklab, ${brandScale.solid}, ${brandScale.solidShade} ${amount})`
const shade = (amount: string) =>
	`color-mix(in srgb, ${brandScale.solidShade} ${amount}, transparent)`
const ink = (amount: string) =>
	`color-mix(in oklab, ${brandScale.onSolid} ${amount}, transparent)`
// The ink moved toward the solid color (a solid region's primary fill under
// the pointer).
const toSolid = (amount: string) =>
	`color-mix(in oklab, ${brandScale.onSolid}, ${brandScale.solid} ${amount})`
// How far a primary fill moves when hovered and pressed, and how far a solid
// region's primary label sits from `solid`: the shifts src/palette/ground.js
// proves (`primaryShifts`), as CSS percentages.
const primaryShifts = { hover: '8%', pressed: '16%', label: '16%' }

/** `tint`: the brand's step 3 with step 12 ink. */
export const tintColors = stylex.createTheme(colors, {
	scheme: palette.scheme,
	background: brandScale.tint,
	foreground: brandScale.onTint,
	card: brandScale.step2,
	cardForeground: brandScale.onTint,
	muted: brandScale.step4,
	mutedForeground: brandScale.onTintMuted,
	accent: brandScale.step5,
	accentForeground: brandScale.onTint,
	selected: brandScale.step6,
	borderStrong: brandScale.step8,
	border: brandScale.alpha7,
	ring: brandScale.step5,
	input: brandScale.alpha7,
	overlay: palette.overlay,
	overlayInk: palette.overlayInk,
	hover: brandScale.alpha3,
	active: brandScale.alpha4,
	tint: brandScale.alpha4,
	tintHover: brandScale.alpha3,
	scrim: palette.scrim,
	checkerA: palette.checkerA,
	checkerB: palette.checkerB,
	accentTint: brandScale.alpha2,
	selectedFill: brandScale.alpha5,
})

/** `tint`: labeled fills on the solid pair, marks and rings in the ink. */
export const tintBrand = stylex.createTheme(brand, {
	accent: brandScale.solid,
	accentForeground: brandScale.onSolid,
	controlOn: brandScale.onTint,
	controlOnHover: `color-mix(in oklab, ${brandScale.onTint}, ${brandScale.tint} 12%)`,
	controlOnForeground: brandScale.tint,
	focusRing: brandScale.onTint,
	primary: brandScale.solid,
	primaryHover: shaded(primaryShifts.hover),
	primaryActive: shaded(primaryShifts.pressed),
	primaryForeground: brandScale.onSolid,
	soft: brandScale.alpha3,
	softActive: brandScale.alpha4,
	text: brandScale.onTintMuted,
	border: brandScale.alpha8,
	mark: brandScale.onTint,
	markForeground: brandScale.tint,
	controlOff: 'transparent',
	controlOffHover: brandScale.alpha3,
	controlOffBorder: brandScale.onTint,
	controlOffForeground: brandScale.onTint,
})

/** `solid`: the brand's solid color with its proven ink. */
export const solidColors = stylex.createTheme(colors, {
	scheme: palette.scheme,
	background: brandScale.solid,
	foreground: brandScale.onSolid,
	card: shaded('8%'),
	cardForeground: brandScale.onSolid,
	muted: shaded('12%'),
	mutedForeground: brandScale.onSolidMuted,
	accent: shaded('12%'),
	accentForeground: brandScale.onSolid,
	selected: shaded('16%'),
	borderStrong: ink('60%'),
	border: ink('40%'),
	ring: ink('40%'),
	input: ink('40%'),
	overlay: palette.overlay,
	overlayInk: brandScale.solidShade,
	hover: shade('10%'),
	active: shade('16%'),
	tint: shade('12%'),
	tintHover: shade('10%'),
	scrim: palette.scrim,
	checkerA: palette.checkerA,
	checkerB: palette.checkerB,
	accentTint: shade('6%'),
	selectedFill: shade('16%'),
})

/** `solid`: every fill, mark and ring is the ink, the solid color on it. */
export const solidBrand = stylex.createTheme(brand, {
	accent: brandScale.onSolid,
	accentForeground: brandScale.solid,
	controlOn: brandScale.onSolid,
	controlOnHover: toSolid('12%'),
	controlOnForeground: brandScale.solid,
	focusRing: brandScale.onSolid,
	primary: brandScale.onSolid,
	primaryHover: toSolid(primaryShifts.hover),
	primaryActive: toSolid(primaryShifts.pressed),
	primaryForeground: shaded(primaryShifts.label),
	soft: shade('10%'),
	softActive: shade('16%'),
	text: brandScale.onSolid,
	border: ink('40%'),
	mark: brandScale.onSolid,
	markForeground: brandScale.solid,
	controlOff: 'transparent',
	controlOffHover: shade('10%'),
	controlOffBorder: brandScale.onSolid,
	controlOffForeground: brandScale.onSolid,
})

/** A tint or solid region: a Card returns to the page as an opaque tile. */
export const coloredGround = stylex.createTheme(ground, { card: palette.card })

/** The region's own paint: its ground and ink, and a pinned mode's scheme. */
export const regionPaint = stylex.create({
	ground: {
		backgroundColor: colors.background,
		color: colors.foreground,
	},
	light: { colorScheme: 'light' },
	dark: { colorScheme: 'dark' },
})
