import { flush } from 'solid-js'

/**
 * Apply `fn`'s signal writes and the DOM work they cause now, the role
 * `react-dom`'s `flushSync` plays in ramka: the morph captures the page right
 * after a commit, so the commit must have reached the DOM.
 */
export function flushSync(fn: () => void): void {
	fn()
	flush()
}
