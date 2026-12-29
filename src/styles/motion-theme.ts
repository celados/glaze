import type { JSX } from '@solidjs/web'

import {
	motionTokens,
	type MotionTier,
	type MotionTokens,
	type SpringTierName,
} from '../motion/fluid/motion-tokens'
import { fluidSpring } from '../motion/fluid/springs'
import { motion } from './tokens.stylex'

export type { MotionTier, MotionTokens } from '../motion/fluid/motion-tokens'

/** Tiers to retune; the others keep Glaze's defaults. */
export type MotionThemeTiers = Partial<Record<SpringTierName, MotionTier>>

/**
 * A motion theme: every value of the `motion` token group for these tiers,
 * computed by the entry that writes Glaze's defaults (`motionTokens()`): the
 * data the JavaScript motion reads and the tier's spring curve for CSS
 * (`<tier>SpringDuration` / `<tier>SpringEasing`, which popup enters and the
 * Switch thumb run) move together, so a retuned tier retunes both. Returns the
 * group's custom properties as an inline style: spread it on the root (or any
 * subtree, which it themes like `createTheme`).
 *
 * ```tsx
 * <html style={motionTheme({ moderate: { duration: 0.24, bounce: 0.1, exit: { duration: 0.16 } } })}>
 * ```
 *
 * StyleX evaluates `createTheme` at build time and cannot call this. A static
 * `stylex.createTheme(motion, values)` must restate every key of each tier it
 * touches from `motionTokens()` (`@celados/glaze/tokens`): a theme that changes
 * only `<tier>` or `<tier>Exit` leaves the CSS springs on the old curve,
 * silently (`scripts/lint-motion-themes.mjs` checks this repository's themes).
 */
export function motionTheme(tiers: MotionThemeTiers): JSX.CSSProperties {
	const values = motionTokens({ ...fluidSpring, ...tiers })
	const style: Record<string, string> = {}
	for (const key of Object.keys(values) as (keyof MotionTokens)[]) {
		const name = /^var\((--[^),\s]+)/.exec(motion[key])?.[1]
		if (name) style[name] = values[key]
	}
	return style as JSX.CSSProperties
}
