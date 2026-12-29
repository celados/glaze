import { createSignal, onSettled, type Accessor } from 'solid-js'

/**
 * Media-query reads that are safe where no `matchMedia` exists (server render,
 * workers). Reading during render is a hydration hazard: render code subscribes
 * through `createReducedMotion`, and handlers, effects and timers call
 * `prefersReducedMotion`.
 */
export const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

/** Current `prefers-reduced-motion`; `false` where there is no `matchMedia`. */
export const prefersReducedMotion = () =>
	typeof matchMedia !== 'undefined' && matchMedia(reducedMotionQuery).matches

/**
 * Reactive reduced-motion match that is `false` on the server and during
 * hydration, then corrects once the component settles on the client.
 */
export function createReducedMotion(): Accessor<boolean> {
	const [matches, setMatches] = createSignal(false)
	onSettled(() => {
		if (typeof matchMedia === 'undefined') return
		const media = matchMedia(reducedMotionQuery)
		const update = () => setMatches(media.matches)
		update()
		media.addEventListener('change', update)
		return () => media.removeEventListener('change', update)
	})
	return matches
}
