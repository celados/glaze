// Fluid Functionalism ThinkingSteps (FF registry/radix/thinking-steps.tsx):
// every step opens its own space and fades in after it, and sources and images
// enter with a blur. The disclosure's panel (the header's and the nested
// details') is CSS on UI SDK's Collapsible (src/styles/thinking-steps.stylex.ts),
// not here: these are the reveals CSS cannot run (a spring to a measured
// height that keeps changing as the step's content streams in, and enters on
// mount). Framework neutral: bindings render the elements. Public as
// `@celados/glaze/motion/thinking-steps`.
//
//   [data-thinking-step]                   outer: height spring (slow)
//     [data-thinking-step-body]            inner: measured, fades in
//
// Heights are measured with offsetHeight and a ResizeObserver, never animated to
// "auto": framer resolves "auto" from the element's transformed size, which
// overshoots under a scaled ancestor.

import { animate, type AnimationPlaybackControls } from 'motion'

import { prefersReducedMotion, resolveSpring } from './springs'

/**
 * A step (FF ThinkingStep): the outer element opens its space on the `slow`
 * spring to the body's measured height; the body fades in (0.24s, easeOut)
 * after `delay` seconds (default 0.08).
 *
 * Requires: `step` holds a `[data-thinking-step-body]` descendant (its
 * content), whose size is watched. Writes: the step's inline `height` and the
 * body's `opacity`. Returns the cleanup.
 */
export function attachThinkingStep(
	step: HTMLElement,
	options: { delay?: number } = {},
) {
	const body = step.querySelector<HTMLElement>('[data-thinking-step-body]')!
	const reduced = prefersReducedMotion()
	let current = 0
	let controls: AnimationPlaybackControls | undefined
	step.style.height = '0px'
	body.style.opacity = '0'
	const fade = animate(
		body,
		{ opacity: 1 },
		reduced
			? { duration: 0 }
			: { duration: 0.24, delay: options.delay ?? 0.08, ease: 'easeOut' },
	)
	const measure = () => {
		const height = body.offsetHeight
		if (height <= 0 || height === current) return
		current = height
		controls?.stop()
		controls = animate(
			step,
			{ height },
			reduced ? { duration: 0 } : resolveSpring(step, 'slow'),
		)
	}
	measure()
	const resize = new ResizeObserver(measure)
	resize.observe(body)
	return () => {
		resize.disconnect()
		fade.stop()
		controls?.stop()
	}
}

/**
 * A source badge (FF ThinkingStepSource): scales up from 0.85 and unblurs on
 * the `moderate` spring (bounce 0) after `delay` seconds; the blur clears in
 * 0.12s.
 *
 * Requires nothing of the structure. Writes the element's `opacity`,
 * `transform` and `filter`. Returns the cleanup.
 */
export function attachThinkingSource(
	source: HTMLElement,
	options: { delay?: number } = {},
) {
	const delay = options.delay ?? 0
	const spring = { ...resolveSpring(source, 'moderate'), delay }
	const controls = animate(
		source,
		{
			opacity: [0, 1],
			scale: [0.85, 1],
			filter: ['blur(4px)', 'blur(0px)'],
		},
		prefersReducedMotion()
			? { duration: 0 }
			: {
					opacity: spring,
					scale: spring,
					filter: { duration: 0.12, delay },
				},
	)
	return () => controls.stop()
}

/**
 * An inline image (FF ThinkingStepImage): fades in (0.2s, easeOut) while the
 * blur clears (0.15s), both after `delay` seconds.
 *
 * Requires nothing of the structure. Writes the element's `opacity` and
 * `filter`. Returns the cleanup.
 */
export function attachThinkingImage(
	image: HTMLElement,
	options: { delay?: number } = {},
) {
	const delay = options.delay ?? 0
	const controls = animate(
		image,
		{ opacity: [0, 1], filter: ['blur(4px)', 'blur(0px)'] },
		prefersReducedMotion()
			? { duration: 0 }
			: {
					opacity: { duration: 0.2, delay, ease: 'easeOut' },
					filter: { duration: 0.15, delay },
				},
	)
	return () => controls.stop()
}
