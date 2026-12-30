// Fluid Functionalism motion tokens (FF registry/default/lib/springs.ts, pinned
// in verification/fluid/upstream.json). Each tier's value is the ENTER spring
// (critically damped except `slow`), its `exit` the matching EXIT tween — no
// bounce, one tier quicker. The bigger the thing that moves, the slower the
// tier; never hand-write a duration.
//
// These constants are the defaults of the `motion` StyleX variables
// (src/styles/tokens.stylex.ts). Components resolve the tier from the element's
// computed variables at animation start, so a theme retunes a region's motion.

import { motion as motionTokens } from '../../styles/tokens.stylex'

export type SpringTier = 'fast' | 'moderate' | 'slow'
export type FluidSpring = {
	readonly type: 'spring'
	readonly duration: number
	readonly bounce: number
}
export type FluidExit = { readonly duration: number }

export const fluidSpring = {
	fast: { type: 'spring', duration: 0.08, bounce: 0, exit: { duration: 0.06 } },
	// Critically damped: lands exactly with no overshoot — short travel and
	// panels that must settle precisely (dropdowns, tabs, merged backgrounds).
	moderate: {
		type: 'spring',
		duration: 0.16,
		bounce: 0,
		exit: { duration: 0.12 },
	},
	slow: {
		type: 'spring',
		duration: 0.24,
		bounce: 0.12,
		exit: { duration: 0.16 },
	},
} as const satisfies Record<SpringTier, FluidSpring & { exit: FluidExit }>

/** CSS color/hover fades (FF `duration-80`), in ms. */
export const fluidColorFadeMs = 80

/**
 * Fallback delay (ms) for deferred unmounts that wait on an exit tween: a
 * throttled tab can stall the animation, so a timer releases after the exit
 * duration plus a safety buffer.
 */
export const exitFallbackMs = (exit: FluidExit) =>
	Math.round(exit.duration * 1000) + 100

const varName = (reference: string) =>
	/^var\((--[^),\s]+)/.exec(reference)?.[1] ?? null

/** A custom property's text at `element`, by its `var()` reference; '' when unset. */
export function readVar(element: Element, reference: string): string {
	const name = varName(reference)
	if (!name || typeof getComputedStyle === 'undefined') return ''
	return getComputedStyle(element).getPropertyValue(name).trim()
}

/**
 * A CSS time variable at `element`, in ms, or null when it is not set. A custom
 * property keeps the text it was written in, and a minifier writes `100ms` as
 * `.1s`: the unit decides, never `parseFloat` alone.
 */
export function readMs(element: Element, reference: string): number | null {
	const [, value, unit] =
		/^([+-]?[\d.]+(?:e[+-]?\d+)?)(ms|s)$/i.exec(readVar(element, reference)) ??
		[]
	const time = Number(value)
	if (!unit || !Number.isFinite(time)) return null
	return unit.toLowerCase() === 's' ? time * 1000 : time
}

/** The enter spring for `tier` as themed at `element` (defaults when unset). */
export function resolveSpring(
	element: Element | null | undefined,
	tier: SpringTier,
): FluidSpring {
	const fallback = fluidSpring[tier]
	const raw = element ? readVar(element, motionTokens[tier]) : ''
	const [duration, bounce] = raw.split(/\s+/).map(Number)
	return {
		type: 'spring',
		duration: Number.isFinite(duration) ? duration! : fallback.duration,
		bounce: Number.isFinite(bounce) ? bounce! : fallback.bounce,
	}
}

const exitVars = {
	fast: motionTokens.fastExit,
	moderate: motionTokens.moderateExit,
	slow: motionTokens.slowExit,
} as const

/** The exit tween for `tier` as themed at `element`. */
export function resolveExit(
	element: Element | null | undefined,
	tier: SpringTier,
): FluidExit {
	const raw = element ? Number(readVar(element, exitVars[tier])) : NaN
	return {
		duration:
			Number.isFinite(raw) && raw > 0 ? raw : fluidSpring[tier].exit.duration,
	}
}

/**
 * A themed px length such as a shape radius, read where it applies. Scaled
 * lengths are `calc(<n> * <unit>)` (the `scaling` group), which a custom
 * property keeps as text, so the reference is resolved by the engine: a hidden
 * probe child takes it as its width and its computed width is the answer.
 */
export function resolvePx(
	element: Element,
	reference: string,
	fallback: number,
) {
	if (typeof document === 'undefined') return fallback
	const probe = document.createElement('span')
	probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:${reference}`
	// `Node`, not `Element`: workers' types merge an HTMLRewriter `Element` into the DOM one.
	const host: Node = element
	host.appendChild(probe)
	const value = Number.parseFloat(getComputedStyle(probe).width)
	probe.remove()
	return Number.isFinite(value) ? value : fallback
}

export function prefersReducedMotion() {
	return (
		typeof matchMedia !== 'undefined' &&
		matchMedia('(prefers-reduced-motion: reduce)').matches
	)
}
