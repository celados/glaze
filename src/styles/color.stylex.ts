import * as stylex from '@stylexjs/stylex'

import { danger, info, success, warning } from './status.stylex'
import { brand, brandScale, colors } from './tokens.stylex'

// The per-component `color` (src/styles/color.ts) is a theme of the `brand`
// group on the component's own root: every part that reads a brand role
// (Button primary, a checked Checkbox, the Switch track, a Progress bar, ...)
// then takes the chosen color, which is Radix Themes' per-component accent.
// The status themes re-point `brand` at a status' roles, so they follow the
// mode bundle's status scales and work in light, dark and system alike; the
// bundle an app imports (`blue.system`) brings its own scale. Declared here,
// not in the mode bundles, because components import this module: it holds
// only these few `brand` themes.

/** `color="danger"`: the brand roles on `danger`'s roles. */
export const dangerColor = stylex.createTheme(brand, {
	accent: danger.primary,
	accentForeground: danger.primaryForeground,
	controlOn: danger.primary,
	controlOnHover: danger.primaryHover,
	focusRing: danger.ring,
	primary: danger.primary,
	primaryHover: danger.primaryHover,
	primaryForeground: danger.primaryForeground,
	soft: danger.soft,
	softActive: danger.softActive,
	text: danger.text,
	border: danger.border,
})

/** `color="success"`: the brand roles on `success`'s roles. */
export const successColor = stylex.createTheme(brand, {
	accent: success.primary,
	accentForeground: success.primaryForeground,
	controlOn: success.primary,
	controlOnHover: success.primaryHover,
	focusRing: success.ring,
	primary: success.primary,
	primaryHover: success.primaryHover,
	primaryForeground: success.primaryForeground,
	soft: success.soft,
	softActive: success.softActive,
	text: success.text,
	border: success.border,
})

/** `color="warning"`: the brand roles on `warning`'s roles. */
export const warningColor = stylex.createTheme(brand, {
	accent: warning.primary,
	accentForeground: warning.primaryForeground,
	controlOn: warning.primary,
	controlOnHover: warning.primaryHover,
	focusRing: warning.ring,
	primary: warning.primary,
	primaryHover: warning.primaryHover,
	primaryForeground: warning.primaryForeground,
	soft: warning.soft,
	softActive: warning.softActive,
	text: warning.text,
	border: warning.border,
})

/** `color="info"`: the brand roles on `info`'s roles. */
export const infoColor = stylex.createTheme(brand, {
	accent: info.primary,
	accentForeground: info.primaryForeground,
	controlOn: info.primary,
	controlOnHover: info.primaryHover,
	focusRing: info.ring,
	primary: info.primary,
	primaryHover: info.primaryHover,
	primaryForeground: info.primaryForeground,
	soft: info.soft,
	softActive: info.softActive,
	text: info.text,
	border: info.border,
})

/**
 * `color="gray"`: ink. Every role the neutral look reads is unset (back to FF's
 * neutral where it is read), so an ink button sits next to brand buttons in a
 * branded app. The switch track and accents take the ink as well.
 */
export const grayColor = stylex.createTheme(brand, {
	accent: colors.foreground,
	accentForeground: colors.background,
	controlOn: colors.foreground,
	controlOnHover: `color-mix(in oklab, ${colors.foreground} 85%, ${colors.background})`,
	focusRing: colors.mutedForeground,
	primary: 'initial',
	primaryHover: 'initial',
	primaryForeground: 'initial',
	soft: 'initial',
	softActive: 'initial',
	text: 'initial',
	border: 'initial',
})

// highContrast (Radix): the solid fill is step 12 with step 1 on it, text is
// step 12; the tints and the border stay.
const hover = (solid: string, on: string) =>
	`color-mix(in oklab, ${solid} 88%, ${on})`

export const dangerHighContrast = stylex.createTheme(brand, {
	accent: danger.high,
	accentForeground: danger.onHigh,
	controlOn: danger.high,
	controlOnHover: hover(danger.high, danger.onHigh),
	focusRing: danger.ring,
	primary: danger.high,
	primaryHover: hover(danger.high, danger.onHigh),
	primaryForeground: danger.onHigh,
	soft: danger.soft,
	softActive: danger.softActive,
	text: danger.high,
	border: danger.border,
})

export const successHighContrast = stylex.createTheme(brand, {
	accent: success.high,
	accentForeground: success.onHigh,
	controlOn: success.high,
	controlOnHover: hover(success.high, success.onHigh),
	focusRing: success.ring,
	primary: success.high,
	primaryHover: hover(success.high, success.onHigh),
	primaryForeground: success.onHigh,
	soft: success.soft,
	softActive: success.softActive,
	text: success.high,
	border: success.border,
})

export const warningHighContrast = stylex.createTheme(brand, {
	accent: warning.high,
	accentForeground: warning.onHigh,
	controlOn: warning.high,
	controlOnHover: hover(warning.high, warning.onHigh),
	focusRing: warning.ring,
	primary: warning.high,
	primaryHover: hover(warning.high, warning.onHigh),
	primaryForeground: warning.onHigh,
	soft: warning.soft,
	softActive: warning.softActive,
	text: warning.high,
	border: warning.border,
})

export const infoHighContrast = stylex.createTheme(brand, {
	accent: info.high,
	accentForeground: info.onHigh,
	controlOn: info.high,
	controlOnHover: hover(info.high, info.onHigh),
	focusRing: info.ring,
	primary: info.high,
	primaryHover: hover(info.high, info.onHigh),
	primaryForeground: info.onHigh,
	soft: info.soft,
	softActive: info.softActive,
	text: info.high,
	border: info.border,
})

/**
 * An imported brand bundle, high contrast: reads the `brandScale` the bundle
 * puts on the same element, so it applies after the bundle.
 */
export const brandHighContrast = stylex.createTheme(brand, {
	accent: brandScale.step12,
	accentForeground: brandScale.step1,
	controlOn: brandScale.step12,
	controlOnHover: hover(brandScale.step12, brandScale.step1),
	focusRing: brandScale.step8,
	primary: brandScale.step12,
	primaryHover: hover(brandScale.step12, brandScale.step1),
	primaryForeground: brandScale.step1,
	soft: brandScale.alpha3,
	softActive: brandScale.alpha4,
	text: brandScale.step12,
	border: brandScale.alpha8,
})
