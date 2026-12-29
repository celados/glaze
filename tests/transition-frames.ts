import type { Page } from '@playwright/test'

import { readFileSync } from 'node:fs'

// What every frame of a state change shows, not only where it ends
// (docs/ui-sdk-migration/conventions.md §8, "State transitions"). A test that
// read only the resting value missed an indeterminate ring that showed a full
// ring, then ran back to its value. `sampleTransitionFrames` records a reading
// on every animation frame from the action to rest; `expectMonotonicToward`
// and `expectNeverPasses` are the two assertions most changes need.
//
// The assertions are plain functions over the frames (no Playwright import),
// so scripts/transition-frames.test.mjs tests them directly.

/**
 * The frames of one state change: the reading before the action, then each
 * frame to rest.
 */
export type TransitionFrames<T> = {
	before: T
	frames: T[]
	/** False when the reading still changed at the time limit. */
	settled: boolean
}

type Sampler = {
	frames: unknown[]
	running: boolean
	read: () => unknown
}

/**
 * Reads `read()` in the page (it may not close over test variables) once before
 * `action` and then on every animation frame until rest: no running finite
 * animation in the document and the same reading for `stableFrames` frames
 * (default 4), or `timeout` ms (default 5000). JavaScript motion that writes
 * style is covered by the reading itself staying put.
 */
export async function sampleTransitionFrames<T>(
	page: Page,
	action: () => Promise<unknown>,
	read: () => T,
	{ stableFrames = 4, timeout = 5000 } = {},
): Promise<TransitionFrames<T>> {
	await page.evaluate((source) => {
		const w = window as unknown as { __transition: Sampler }
		// oxlint-disable-next-line typescript/no-implied-eval -- rebuilds a probe serialized from the test into the page
		const read = new Function(`return (${source})`)() as () => unknown
		w.__transition = { frames: [read()], running: true, read }
		const tick = () => {
			if (!w.__transition.running) return
			w.__transition.frames.push(w.__transition.read())
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, read.toString())
	await action()
	const settled = await page.evaluate(
		async ({ stableFrames, timeout }) => {
			const w = window as unknown as { __transition: Sampler }
			const frame = () => new Promise((r) => requestAnimationFrame(r))
			const deadline = performance.now() + timeout
			const same = () => {
				const tail = w.__transition.frames.slice(-stableFrames)
				return (
					tail.length === stableFrames &&
					tail.every((f) => JSON.stringify(f) === JSON.stringify(tail[0]))
				)
			}
			const running = () =>
				document
					.getAnimations()
					.some(
						(a) =>
							a.playState === 'running' &&
							a.effect?.getComputedTiming().endTime !== Infinity,
					)
			await frame()
			while (performance.now() < deadline) {
				await frame()
				if (!running() && same()) return true
			}
			return false
		},
		{ stableFrames, timeout },
	)
	const frames = await page.evaluate(() => {
		const w = window as unknown as { __transition: Sampler }
		w.__transition.running = false
		return w.__transition.frames
	})
	const [before, ...after] = frames as T[]
	return { before: before as T, frames: after, settled }
}

const fail = (message: string, frames: number[]): never => {
	throw new Error(`${message}\n  frames: ${frames.join(', ')}`)
}

/**
 * Every frame moves toward `target` or stays, and none passes it by more than
 * `overshoot` (the same units as the frames); the last frame is on it within
 * `tolerance`. Take `overshoot` from the token the change runs on
 * (`springOvershoot`): 0 for a critically damped tier.
 */
export function expectMonotonicToward(
	frames: number[],
	target: number,
	{
		tolerance = 0.5,
		overshoot = 0,
	}: { tolerance?: number; overshoot?: number } = {},
) {
	if (!frames.length) fail('no frames', frames)
	const start = frames[0]!
	const direction = Math.sign(target - start)
	for (let i = 1; i < frames.length; i++) {
		const step = (frames[i]! - frames[i - 1]!) * direction
		const past = (frames[i]! - target) * direction
		if (past > overshoot + tolerance)
			fail(
				`frame ${i} (${frames[i]}) passes ${target} by ${past}, more than the token's overshoot ${overshoot}`,
				frames,
			)
		// Moving back is allowed only while settling from an overshoot.
		if (step < -tolerance && (frames[i - 1]! - target) * direction <= tolerance)
			fail(
				`frame ${i} (${frames[i]}) moves away from ${target} (from ${frames[i - 1]})`,
				frames,
			)
	}
	const last = frames.at(-1)!
	if (Math.abs(last - target) > tolerance)
		fail(`rests at ${last}, not ${target}`, frames)
}

/**
 * No frame shows `value` (within `tolerance`): a state the change must never
 * pass through.
 */
export function expectNeverPasses(
	frames: number[],
	value: number,
	{ tolerance = 0.5 }: { tolerance?: number } = {},
) {
	frames.forEach((frame, i) => {
		if (Math.abs(frame - value) <= tolerance)
			fail(
				`frame ${i} shows ${frame}, which the change must never pass through (${value})`,
				frames,
			)
	})
}

/**
 * The overshoot of a spring tier's CSS curve, as a fraction of the travel: the
 * largest point of the generated `motion.<tier>SpringEasing` `linear()` above 1
 * (0 for a critically damped tier). Multiply by the travel for
 * `expectMonotonicToward`'s `overshoot`.
 */
export function springOvershoot(
	tier: 'fast' | 'moderate' | 'slow',
	tokens = readFileSync(
		new URL('../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	),
) {
	const match = new RegExp(
		`${tier}SpringEasing:\\s*'linear\\(([^']*)\\)'`,
	).exec(tokens)
	if (!match) throw new Error(`motion.${tier}SpringEasing not found`)
	const points = match[1]!.split(',').map((p) => Number.parseFloat(p))
	return Math.max(0, Math.max(...points) - 1)
}
