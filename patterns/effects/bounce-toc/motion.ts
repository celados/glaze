import { animate, type AnimationPlaybackControls } from 'motion'

import { quadraticBezier } from './utils'
const bounceTocSpring = {
	type: 'spring',
	stiffness: 280,
	damping: 18,
	mass: 0.3,
} as const
export function attachBounceToc(list: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined,
		y = 0,
		initialized = false,
		previousIndex = -1
	const update = (snap = false) => {
		const dot = list.querySelector<HTMLElement>('[data-bounce-indicator]'),
			active = list.querySelector<HTMLElement>('[data-active]')?.parentElement
		if (!dot || !active) {
			animation?.stop()
			initialized = false
			previousIndex = -1
			return
		}
		const index = Array.from(list.children).indexOf(active),
			destination = active.offsetTop + (active.offsetHeight - 6) / 2
		animation?.stop()
		const write = (x: number, nextY: number) => {
			y = nextY
			dot.style.transform = `translateX(${x}px) translateY(${y}px)`
		}
		if (!initialized || snap || reduced.matches || index === previousIndex)
			write(0, destination)
		else {
			const start = y,
				travel = Math.abs(destination - start),
				longJump = Math.min(1, Math.max(0, (travel - 48) / 120)),
				controlX = -Math.min(40, Math.max(8, travel * 0.25)),
				controlY =
					destination + ((start + destination) / 2 - destination) * longJump
			animation = animate(0, 1, {
				...bounceTocSpring,
				stiffness: 280 - 60 * longJump,
				damping: 18 + longJump,
				mass: 0.3 + 0.15 * longJump,
				onUpdate: (progress) =>
					write(
						quadraticBezier(0, controlX, 0, progress),
						quadraticBezier(start, controlY, destination, progress),
					),
				onComplete: () => write(0, destination),
			})
		}
		initialized = true
		previousIndex = index
	}
	const changes = new MutationObserver(() => update())
	changes.observe(list, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['data-active'],
	})
	const snap = () => update(true),
		resize = new ResizeObserver(snap)
	resize.observe(list)
	reduced.addEventListener('change', snap)
	update()
	return () => {
		changes.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', snap)
		animation?.stop()
	}
}
