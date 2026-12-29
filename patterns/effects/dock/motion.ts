import { springValue } from 'motion'

import { layoutSpring } from '../../shared/presets'
// Keep the viewport position spring alive when the active pill changes DOM owners.
export function attachDock(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		x = springValue<number>(0, layoutSpring),
		y = springValue<number>(0, layoutSpring)
	let initialized = false,
		pill: HTMLElement | null = null,
		rect: DOMRect | undefined
	const write = () => {
		if (pill && rect)
			pill.style.transform = `translateX(${x.get() - rect.x}px) translateY(${y.get() - rect.y}px)`
	}
	const offX = x.on('change', write),
		offY = y.on('change', write)
	const update = () => {
		const next = root.querySelector<HTMLElement>('[data-dock-pill]')
		if (next === pill) return
		pill = next
		if (!pill) {
			initialized = false
			return
		}
		rect = pill.parentElement!.getBoundingClientRect()
		if (!initialized || reduced.matches) {
			x.jump(rect.x)
			y.jump(rect.y)
		} else {
			x.set(rect.x)
			y.set(rect.y)
		}
		initialized = true
		write()
	}
	const snap = () => {
		if (pill) {
			rect = pill.parentElement!.getBoundingClientRect()
			x.jump(rect.x)
			y.jump(rect.y)
			write()
		}
	}
	const observer = new MutationObserver(update)
	observer.observe(root, { childList: true, subtree: true })
	const resize = new ResizeObserver(snap)
	resize.observe(root)
	reduced.addEventListener('change', snap)
	update()
	return () => {
		observer.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', snap)
		offX()
		offY()
		x.destroy()
		y.destroy()
	}
}
