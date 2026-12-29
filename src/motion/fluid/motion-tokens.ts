import { createGeneratorEasing, generateLinearEasing, spring } from 'motion'

// The `motion` token group's values, computed from the Fluid spring tiers. The
// one place a tier (enter spring duration and bounce, exit tween duration)
// becomes every value Glaze reads: the data string the JavaScript motion
// resolves at animation start, the exit time, the CSS time of the tier, and the
// tier's spring curve as a CSS transition (`<tier>SpringDuration`, the settle
// time, and `<tier>SpringEasing`, the `linear()` curve) for every spring CSS
// runs: popup enters on `data-starting-style`, the Switch thumb. It is the only
// source of spring curves in the library.
//
// Glaze's own defaults in src/styles/tokens.stylex.ts are written from it
// (scripts/generate-motion-tokens.mjs; `bun run lint` fails when stale), and
// `motionTheme()` (src/styles/motion-theme.ts) builds a retuned theme from it,
// so a theme that retunes a tier retunes its CSS springs with it. No StyleX import
// here: the generator runs it outside a StyleX build.

export type SpringTierName = 'fast' | 'moderate' | 'slow'

/** One motion tier, in seconds: the enter spring and the exit tween. */
export type MotionTier = {
	/** The enter spring's visual duration (motion's `duration`), seconds. */
	readonly duration: number
	/** The enter spring's bounce, 0 (critically damped) to 1. */
	readonly bounce: number
	/** The exit tween (ease-out), seconds. */
	readonly exit: { readonly duration: number }
}

type MotionTiers = Readonly<Record<SpringTierName, MotionTier>>

/** Every key of the `motion` token group, with its CSS value. */
export type MotionTokens = {
	[
		T in SpringTierName as
			| T
			| `${T}Exit`
			| `${T}Duration`
			| `${T}SpringDuration`
			| `${T}SpringEasing`
	]: string
} & {
	colorFade: string
	loopDuration: string
	loopBreathDuration: string
	spinnerDuration: string
}

/** FF `duration-80`: the hover and press color fades. */
export const colorFadeMs = 80

/**
 * The indeterminate loops, ms: Progress's bar sweeps (and its reduced-motion
 * pulse) in 2s while the ring's dash breathes over 4s, the rhythm of FF's old
 * loading glyph. `spinner` is the loading glyph's lap: one eased 1s turn
 * (FF `spinner-turn`, `spinner-breathe`). Not a spring tier: a retuned tier
 * leaves them; the review tempo slows them with the tiers.
 */
export const loopMs = { loop: 2000, breath: 4000, spinner: 1000 }

/**
 * A spring as `motion` plays it through WAAPI (spring.applyToOptions →
 * createGeneratorEasing, then generateLinearEasing at its 10ms resolution): the
 * settle time and the `linear()` easing, so a CSS transition follows the curve
 * the JavaScript motion animates for the same tier.
 */
function springCss(tier: { duration: number; bounce: number }) {
	// `keyframes` as motion's `spring.applyToOptions` passes them (not part of
	// the public `Transition` type, hence not a literal).
	const options = {
		duration: tier.duration * 1000,
		bounce: tier.bounce,
		keyframes: [0, 1],
	}
	const generated = createGeneratorEasing(options, 100, spring)
	const ms = Math.round(generated.duration * 1000)
	return {
		duration: `${ms}ms`,
		easing: generateLinearEasing(generated.ease, ms),
	}
}

const ms = (seconds: number) => `${Math.round(seconds * 1000)}ms`

/** The whole `motion` group for these tiers. */
export function motionTokens(
	tiers: MotionTiers,
	colorFade = colorFadeMs,
	loops: { loop: number; breath: number; spinner: number } = loopMs,
): MotionTokens {
	const out: Record<string, string> = {}
	for (const name of ['fast', 'moderate', 'slow'] as const) {
		const tier = tiers[name]
		const curve = springCss(tier)
		out[name] = `${tier.duration} ${tier.bounce}`
		out[`${name}Exit`] = String(tier.exit.duration)
		out[`${name}Duration`] = ms(tier.duration)
		out[`${name}SpringDuration`] = curve.duration
		out[`${name}SpringEasing`] = curve.easing
	}
	out.colorFade = `${colorFade}ms`
	out.loopDuration = `${loops.loop}ms`
	out.loopBreathDuration = `${loops.breath}ms`
	out.spinnerDuration = `${loops.spinner}ms`
	return out as MotionTokens
}
