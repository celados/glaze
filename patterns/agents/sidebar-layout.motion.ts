import { animate, type AnimationPlaybackControls } from 'motion'

import { layoutSpring } from '../shared/presets'
// Both upstream sidebars use position-only layout projection; rows do not scale.
export function attachSidebarLayout(root: HTMLElement, selector: string) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let positions = new Map<HTMLElement, { top: number; left: number }>()
	const running = new Map<HTMLElement, AnimationPlaybackControls>()
	const measure = () => {
		const next = new Map<HTMLElement, { top: number; left: number }>()
		for (const row of root.querySelectorAll<HTMLElement>(selector)) {
			const position = { top: row.offsetTop, left: row.offsetLeft }
			const before = positions.get(row)
			next.set(row, position)
			if (
				before &&
				(before.top !== position.top || before.left !== position.left)
			) {
				const visual = row.getBoundingClientRect()
				running.get(row)?.stop()
				row.style.transform = 'none'
				const target = row.getBoundingClientRect()
				// Offsets exclude transforms, while the live rectangle preserves a interrupted glide.
				const dy = visual.top - target.top + before.top - position.top,
					dx = visual.left - target.left + before.left - position.left
				if (!reduced.matches) {
					// Apply the inverse before paint; animate() otherwise schedules it one frame late.
					row.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
					running.set(
						row,
						animate(row, { x: [dx, 0], y: [dy, 0] }, layoutSpring),
					)
				}
			}
		}
		for (const [row, animation] of running)
			if (!next.has(row)) {
				animation.stop()
				running.delete(row)
			}
		positions = next
	}
	measure()
	const changes = new MutationObserver(measure)
	changes.observe(root, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['data-depth', 'data-open'],
	})
	const resize = new ResizeObserver(measure)
	resize.observe(root)
	const policy = () => {
		if (reduced.matches) {
			for (const animation of running.values()) animation.complete()
			measure()
		}
	}
	reduced.addEventListener('change', policy)
	return () => {
		changes.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', policy)
		for (const animation of running.values()) animation.stop()
	}
}
