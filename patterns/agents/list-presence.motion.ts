import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut, layoutSpring } from '../shared/presets'

// Display-only lists use inert exit snapshots; live rows retain their real owners.
export function attachListPresence(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const positions = new Map<
		HTMLElement,
		{ top: number; left: number; width: number; height: number }
	>()
	const animations = new Set<AnimationPlaybackControls>()
	const exits = new Set<HTMLElement>()
	const record = () => {
		positions.clear()
		for (const child of Array.from(root.children))
			if (child instanceof HTMLElement && !exits.has(child))
				positions.set(child, {
					top: child.offsetTop,
					left: child.offsetLeft,
					width: child.offsetWidth,
					height: child.offsetHeight,
				})
	}
	const play = (element: HTMLElement, y: number[], opacity?: number[]) => {
		const animation = animate(
			element,
			{ y, ...(opacity ? { opacity } : {}) },
			{ ...layoutSpring, opacity: { duration: 0.18, ease: easeOut } },
		)
		animations.add(animation)
		void animation.then(() => animations.delete(animation))
	}
	const observer = new MutationObserver((records) => {
		for (const mutation of records)
			for (const child of Array.from(mutation.removedNodes)) {
				if (
					!(child instanceof HTMLElement) ||
					!positions.has(child) ||
					reduced.matches
				)
					continue
				const rect = positions.get(child)!
				const snapshot = child.cloneNode(true) as HTMLElement
				snapshot.inert = true
				snapshot.setAttribute('aria-hidden', 'true')
				snapshot.removeAttribute('id')
				for (const element of snapshot.querySelectorAll('[id]'))
					element.removeAttribute('id')
				Object.assign(snapshot.style, {
					position: 'absolute',
					top: `${rect.top}px`,
					left: `${rect.left}px`,
					width: `${rect.width}px`,
					height: `${rect.height}px`,
					pointerEvents: 'none',
				})
				exits.add(snapshot)
				root.appendChild(snapshot)
				const animation = animate(
					snapshot,
					{ y: [0, -3], opacity: [1, 0] },
					{ duration: 0.18, ease: easeOut },
				)
				animations.add(animation)
				void animation.then(() => {
					snapshot.remove()
					exits.delete(snapshot)
					animations.delete(animation)
				})
			}
		for (const child of Array.from(root.children)) {
			if (
				!(child instanceof HTMLElement) ||
				exits.has(child) ||
				reduced.matches
			)
				continue
			const previous = positions.get(child)
			if (!previous) play(child, [6, 0], [0, 1])
			else if (previous.top !== child.offsetTop)
				play(child, [previous.top - child.offsetTop, 0])
		}
		record()
	})
	record()
	for (const child of positions.keys())
		if (!reduced.matches) play(child, [6, 0], [0, 1])
	observer.observe(root, { childList: true })
	return () => {
		observer.disconnect()
		for (const animation of animations) animation.stop()
		for (const exit of exits) exit.remove()
	}
}
