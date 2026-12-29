// Helpers shared by the motion tiles, ported from vercel-labs/ui
// apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0).
import type { MovePoint } from '@ui-sdk/core'

import { solveSpring } from '@ui-sdk/core/gesture'
import { createEffect } from 'solid-js'

const reduced = () =>
	typeof window !== 'undefined' &&
	window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Animates elements marked `data-flip` under `root` from where they were to
 * where they are, so the others make room. Runs after each change of `track`
 * (the list's order), once the DOM has moved.
 */
export function createFlip(
	root: () => HTMLElement | undefined,
	track: () => unknown,
) {
	let last = new Map<string, { x: number; y: number }>()
	createEffect(track, () => {
		const el = root()
		if (!el) return
		const next = new Map<string, { x: number; y: number }>()
		const calm = reduced()
		for (const item of el.querySelectorAll<HTMLElement>('[data-flip]')) {
			const id = item.dataset.flip!
			const at = { x: item.offsetLeft, y: item.offsetTop }
			const was = last.get(id)
			next.set(id, at)
			if (!was || calm || item.hasAttribute('data-grabbed')) continue
			const dx = was.x - at.x
			const dy = was.y - at.y
			if (dx || dy) {
				item.animate(
					[{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
					{ duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
				)
			}
		}
		last = next
	})
}

/** Measures a root element into the store's `size`, for bounds that follow the tile. */
export function observeSize(
	el: HTMLElement,
	write: (size: { w: number; h: number }) => void,
) {
	const observer = new ResizeObserver(() =>
		write({ w: el.clientWidth, h: el.clientHeight }),
	)
	observer.observe(el)
	write({ w: el.clientWidth, h: el.clientHeight })
	return () => observer.disconnect()
}

/** Runs a 2D spring from `from` to `to`, calling `paint` each frame. Returns a cancel. */
export function runSpring(
	from: MovePoint,
	to: MovePoint,
	velocity: MovePoint,
	paint: (point: MovePoint) => void,
	done?: () => void,
	{ response = 0.42, damping = 0.7, tolerance = 0.4 } = {},
) {
	if (reduced()) {
		paint(to)
		done?.()
		return () => {}
	}
	const sx = solveSpring(response, damping, from.x - to.x, velocity.x)
	const sy = solveSpring(response, damping, from.y - to.y, velocity.y)
	const start = performance.now()
	let frame = 0
	const tick = (now: number) => {
		const t = now - start
		const x = sx.position(t)
		const y = sy.position(t)
		const still =
			Math.abs(x) < tolerance &&
			Math.abs(y) < tolerance &&
			Math.abs(sx.velocity(t)) < 0.05 * tolerance &&
			Math.abs(sy.velocity(t)) < 0.05 * tolerance
		if (still) {
			paint(to)
			done?.()
			return
		}
		paint({ x: to.x + x, y: to.y + y })
		frame = requestAnimationFrame(tick)
	}
	frame = requestAnimationFrame(tick)
	return () => cancelAnimationFrame(frame)
}
