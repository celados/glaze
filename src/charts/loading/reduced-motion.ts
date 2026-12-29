// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/loading/reduced-motion.ts at 9bdabac.
import { createSignal, onSettled } from 'solid-js'

const QUERY = '(prefers-reduced-motion: reduce)'

/** The current preference, read once per frame or animation start (false on the server). */
export const prefersReducedMotion = (): boolean =>
	typeof window !== 'undefined' && window.matchMedia(QUERY).matches

/** The preference as an accessor: false until the client mounts (server render and hydration agree), then live. */
export const createPrefersReducedMotion = (): (() => boolean) => {
	const [reduce, setReduce] = createSignal(false)
	onSettled(() => {
		const list = window.matchMedia(QUERY)
		const sync = (): void => {
			setReduce(list.matches)
		}
		sync()
		list.addEventListener('change', sync)
		return () => {
			list.removeEventListener('change', sync)
		}
	})
	return reduce
}
