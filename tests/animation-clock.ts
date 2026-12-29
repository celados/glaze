import type { Locator, Page } from '@playwright/test'

// A short CSS animation or transition is tested by stepping its clock, never by
// hoping a wall-clock frame lands inside it (docs/ui-sdk-migration/conventions.md
// §8): a 100ms turn spans six frames at 60Hz, and a loaded machine skips them.
// `holdAnimations` pauses every animation on the matching elements the frame it
// is created, before it advances; `stepAnimation` then seeks that animation
// through its duration and reads the element at each step.

/** In the page: pause each animation on `selector`'s elements once, every frame. */
function holdIn(selector: string) {
	const held = new WeakSet<Animation>()
	const tick = () => {
		for (const element of document.querySelectorAll(selector))
			for (const animation of element.getAnimations())
				if (!held.has(animation)) {
					held.add(animation)
					animation.pause()
				}
		requestAnimationFrame(tick)
	}
	requestAnimationFrame(tick)
}

/**
 * Pauses every animation (CSS animation or transition) that starts on an
 * element matching `selector`, in the first frame it exists: before any frame
 * of it is painted. `when: 'load'` installs the observer as an init script,
 * before the page's own scripts (call it before the page opens, for an
 * animation that plays at first paint); `'now'` installs it on the open page
 * (before the mount or the press that starts the animation).
 */
export async function holdAnimations(
	page: Page,
	selector: string,
	when: 'load' | 'now',
) {
	if (when === 'load') await page.addInitScript(holdIn, selector)
	else await page.evaluate(holdIn, selector)
}

/** One step of `stepAnimation`: the fraction of the duration and the reading. */
export type AnimationStep<T> = { fraction: number; value: T }

/**
 * Seeks the one animation on `target` (held by `holdAnimations`, or any still
 * running) to each fraction of its duration and reads `probe(element)` there;
 * returns its name (`animationName`, or `transitionProperty` for a CSS
 * transition), its duration in ms and the readings, in order. The animation is
 * left finished. `probe` runs in the page, so it may not close over test
 * variables.
 */
export async function stepAnimation<T>(
	target: Locator,
	probe: (element: Element) => T,
	fractions: number[] = [0, 0.25, 0.5, 0.75, 1],
) {
	await target.evaluate(async (element) => {
		const deadline = performance.now() + 5000
		while (element.getAnimations().length === 0) {
			if (performance.now() > deadline) break
			await new Promise(requestAnimationFrame)
		}
	})
	return target.evaluate(
		(element, { source, fractions }) => {
			// oxlint-disable-next-line typescript/no-implied-eval -- rebuilds a probe serialized from the test into the page
			const read = new Function(`return (${source})`)() as (
				element: Element,
			) => unknown
			const animations = element.getAnimations()
			if (animations.length !== 1)
				throw new Error(
					`stepAnimation: ${animations.length} animations on the target, expected 1`,
				)
			const animation = animations[0]!
			animation.pause()
			const duration = Number(animation.effect!.getComputedTiming().duration)
			const steps = fractions.map((fraction) => {
				animation.currentTime = fraction * duration
				return { fraction, value: read(element) }
			})
			const name =
				'animationName' in animation
					? String(animation.animationName)
					: String(
							(animation as { transitionProperty?: string }).transitionProperty,
						)
			animation.finish()
			return { name, duration, steps: steps as AnimationStep<T>[] }
		},
		{ source: probe.toString(), fractions },
	)
}
