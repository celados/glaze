/**
 * Pure pull-to-dismiss math. Split from `gesture-math.ts` so the zoom engine
 * can live in a lazy chunk without dragging this onto that graph — and so
 * pull-to-dismiss does not statically import the zoom arithmetic.
 */

import { clamp, round, type GestureAxis } from './gesture-shared'

export type { GestureAxis } from './gesture-shared'

/** Vertical travel flattens toward `dismissDistance * this` as a ceiling. */
export const PULL_DAMP_TRAVEL_RATIO = 1.2

/**
 * Horizontal travel flattens toward `dismissDistance * this` as a ceiling.
 * X needs its own (much shorter) leash: Y is what the gesture reads, X is
 * only follow-along liveliness — and on a trackpad a horizontal flick's
 * momentum tail can pour thousands of px into the accumulator, which under
 * proportional damping walked the image clean off the screen.
 */
export const PULL_DAMP_X_TRAVEL_RATIO = 0.5

export interface PullTransform {
	/** Damped horizontal translation (px). */
	x: number
	/** Damped vertical translation (px). */
	y: number
	/** Shrink scale (1 at rest → `minScale` at/after the threshold). */
	scale: number
	/** 0 at rest → 1 at the dismiss threshold (clamped). */
	progress: number
}

/**
 * Asymptotic damping for a pull-to-dismiss drag. Vertical travel moves ~1:1
 * near the origin then flattens toward a ceiling of
 * `dismissDistance * PULL_DAMP_TRAVEL_RATIO`. Horizontal travel is scaled by
 * the same damping factor (so the content never slides sideways faster than
 * it falls) and then leashed to its own, shorter asymptotic ceiling of
 * `dismissDistance * PULL_DAMP_X_TRAVEL_RATIO` — sideways motion is
 * follow-along liveliness, never travel, so no amount of accumulated input
 * (e.g. a trackpad flick's momentum tail) can slide the content far off-axis.
 * Neither curve ever reverses regardless of drag distance.
 */
export function computePullTransform(
	rawDeltaX: number,
	rawDeltaY: number,
	dismissDistance: number,
	minScale: number,
): PullTransform {
	const absY = Math.abs(rawDeltaY)
	const maxTravel = dismissDistance * PULL_DAMP_TRAVEL_RATIO
	const dampedAbsY = maxTravel * (1 - Math.exp(-absY / maxTravel))
	const dampedY = Math.sign(rawDeltaY) * dampedAbsY
	const dampFactor = absY > 0 ? dampedAbsY / absY : 1
	// Same near-origin slope as the previous proportional damping (the leash's
	// derivative at 0 is exactly `dampFactor`), but flattening to the ceiling.
	const maxTravelX = dismissDistance * PULL_DAMP_X_TRAVEL_RATIO
	const dampedX =
		Math.sign(rawDeltaX) *
		maxTravelX *
		(1 - Math.exp(-(Math.abs(rawDeltaX) * dampFactor) / maxTravelX))

	const progress = Math.min(absY / dismissDistance, 1)
	const scale = 1 - progress * (1 - minScale)

	return { x: dampedX, y: dampedY, scale, progress }
}

/** Average vertical velocity (px/s) across a series of `{ y, t }` samples. */
export function computePullVelocity(
	samples: readonly { y: number; t: number }[],
): number {
	if (samples.length < 2) return 0
	const first = samples[0]!
	const last = samples[samples.length - 1]!
	const dt = last.t - first.t
	if (dt === 0) return 0
	return ((last.y - first.y) / dt) * 1000
}

/**
 * Direction-lock: `'none'` until the pointer travels past `lockDistance`, then
 * whichever axis dominates. Ties resolve to vertical (favoring dismiss).
 */
export function resolveDragAxis(
	deltaX: number,
	deltaY: number,
	lockDistance: number,
): GestureAxis {
	if (Math.hypot(deltaX, deltaY) < lockDistance) return 'none'
	return Math.abs(deltaY) >= Math.abs(deltaX) ? 'vertical' : 'horizontal'
}

/**
 * Whether a completed pull should dismiss: either dragged past the distance
 * threshold, or flicked fast enough in the same direction as the drag.
 */
export function shouldDismissPull(
	deltaY: number,
	velocity: number,
	dismissDistance: number,
	dismissVelocity: number,
): boolean {
	const sameDirection =
		(deltaY > 0 && velocity > 0) || (deltaY < 0 && velocity < 0)
	return (
		Math.abs(deltaY) >= dismissDistance ||
		(Math.abs(velocity) >= dismissVelocity && sameDirection)
	)
}

/**
 * Which axis a wheel event favors. `'none'` for a zero delta; ties (equal
 * magnitudes) resolve to vertical to mirror {@link resolveDragAxis}.
 */
export function wheelAxis(deltaX: number, deltaY: number): GestureAxis {
	if (deltaX === 0 && deltaY === 0) return 'none'
	return Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical'
}

/** `wheelDelta` of one mouse-wheel notch, in every engine that reports notches. */
const NOTCH_WHEEL_DELTA = 120
/** `wheelDelta` per pixel for continuous input (trackpads). */
const CONTINUOUS_WHEEL_DELTA_PER_PX = 3
/** Pixels per line in Chromium and WebKit on macOS. */
const MAC_PX_PER_LINE = 40
/** macOS reports a notched wheel's line delta as a 16.16 fixed-point number. */
const MAC_LINE_FRACTION = 65536

/**
 * Whether a wheel event comes from a notched mouse wheel rather than a
 * trackpad. `deltaMode` alone does not tell: only Firefox reports a mouse wheel
 * in lines, Chromium and WebKit report pixels for both.
 *
 * - Chromium: `wheelDelta` counts whole notches (120 each) while the delta is
 *   the scroll distance, so the two lose the fixed ratio a trackpad keeps.
 * - WebKit: the delta is an accelerated fraction of a line (`4.000244140625`),
 *   where a trackpad reports whole pixels.
 *
 * A mouse that scrolls continuously (Magic Mouse, smooth-scrolling drivers)
 * sends what a trackpad sends and reads as one.
 */
export function isMouseWheel(event: WheelEvent): boolean {
	// Before any delta: Firefox reports pixels to a page that reads those first.
	if (event.deltaMode !== 0) return true
	const vertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
	const delta = Math.abs(vertical ? event.deltaY : event.deltaX)
	// Not in lib.dom: deprecated, but shipped by every engine.
	const legacy = event as WheelEvent & {
		wheelDeltaX?: number
		wheelDeltaY?: number
	}
	const wheelDelta = Math.abs(
		(vertical ? legacy.wheelDeltaY : legacy.wheelDeltaX) ?? 0,
	)
	const continuousRatio =
		Math.abs(wheelDelta - delta * CONTINUOUS_WHEEL_DELTA_PER_PX) < 1
	// The ratio also keeps page zoom, which scales Chromium's deltas into
	// fractions, from passing for WebKit's line fractions.
	return continuousRatio
		? !Number.isInteger(delta) &&
				Number.isInteger((delta * MAC_LINE_FRACTION) / MAC_PX_PER_LINE)
		: wheelDelta > 0 && wheelDelta % NOTCH_WHEEL_DELTA === 0
}

/**
 * Generate a CSS/WAAPI `linear()` easing string approximating a damped spring,
 * for iOS-style rubber-band *release* snap-backs.
 *
 * The returned easing maps progress `0 → 1` to the fraction of the journey
 * from the released position back to rest. Unlike a plain ease-out it is
 * velocity-aware: with a positive `initialVelocity` the curve first dips below
 * `0` — i.e. the content *follows through* in the release direction before
 * springing back — and it always finishes with a small settle overshoot above
 * `1`, landing exactly at `1`. This mirrors how a native spring picks up the
 * gesture's release velocity instead of reversing from a dead stop.
 *
 * All physics run in normalized progress time, so the caller controls the wall-
 * clock feel purely through the animation's `duration`.
 *
 * @param initialVelocity Release velocity in normalized units — the spring's
 *   `d(fraction)/d(progress)` at `p = 0`. Positive continues past the start
 *   (follow-through); `0` releases at rest. Callers derive it from the real
 *   pointer velocity: `velocity * durationSeconds / releaseAmplitudePx`.
 * @param damping Damping ratio ζ. Lower (`< 1`) is under-damped and *will*
 *   overshoot rest (bouncy). The default `1` is **critically damped**: given a
 *   sane release velocity it approaches rest monotonically and provably never
 *   crosses it, so the easing output never exceeds `1` — no overshoot past rest,
 *   no overflow. Values `> 1` are over-damped (even softer, still no overshoot).
 *   The "life" comes purely from the velocity follow-through, never an end bounce.
 * @param settle The `ζω` product controlling how completely the spring settles
 *   by `p = 1`. Larger settles more fully (crisper arrival, less tail).
 * @param samples Number of `linear()` stops (more = smoother, longer string).
 */
export function springEasingLinear(
	initialVelocity = 0,
	damping = 1,
	settle = 6,
	samples = 40,
): string {
	const zeta = clamp(damping, 0.05, 4)
	const omega = settle / zeta // natural frequency (ζω = settle)
	const vn = initialVelocity

	// s(p) is the remaining-distance fraction: s(0) = 1, s(∞) = 0, s'(0) = vn.
	// The easing is e(p) = 1 − s(p), so e(0) = 0 and e settles at 1. When s stays
	// positive (critical / over-damped) e never exceeds 1 → no overshoot past rest.
	let s: (p: number) => number
	if (zeta < 1) {
		// Under-damped — oscillates, overshoots rest.
		const omegaD = omega * Math.sqrt(1 - zeta * zeta)
		const c = (vn + zeta * omega) / omegaD
		s = (p) =>
			Math.exp(-zeta * omega * p) *
			(Math.cos(omegaD * p) + c * Math.sin(omegaD * p))
	} else if (zeta === 1) {
		// Critically damped — fastest non-overshooting approach to rest.
		s = (p) => Math.exp(-omega * p) * (1 + (vn + omega) * p)
	} else {
		// Over-damped — two real roots, monotonic settle.
		const rate = omega * Math.sqrt(zeta * zeta - 1)
		const r1 = -zeta * omega + rate
		const r2 = -zeta * omega - rate
		const a = (vn - r2) / (r1 - r2)
		const b = 1 - a
		s = (p) => a * Math.exp(r1 * p) + b * Math.exp(r2 * p)
	}

	const points: string[] = []
	for (let i = 0; i < samples; i += 1) {
		if (i === samples - 1) {
			// Pin the final stop exactly at rest so the transform lands clean.
			points.push('1')
			break
		}
		const p = i / (samples - 1)
		// Never allow a stop past rest — a hard guarantee against overshoot/overflow
		// even if an under-damped ζ is requested. Follow-through (values < 0, i.e.
		// continuing in the release direction) is intentionally left unclamped.
		points.push(String(Math.min(round(1 - s(p), 4), 1)))
	}
	return `linear(${points.join(', ')})`
}
