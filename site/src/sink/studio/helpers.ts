// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the shared helpers the map, week, chat and film primitives use, unchanged.

export const reduced = () =>
	typeof window !== 'undefined' &&
	window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function observeWidth(el: HTMLElement, write: (width: number) => void) {
	const observer = new ResizeObserver(() => write(el.clientWidth))
	observer.observe(el)
	write(el.clientWidth)
	return () => observer.disconnect()
}

export const clock = (minutes: number) =>
	`${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
