import {
	animate,
	motionValue,
	styleEffect,
	type AnimationPlaybackControls,
} from 'motion'

import { buttonSwapSpring, easeOut, layoutSpring } from '../shared/presets'

// beUI agent-activity uses SPRING_LAYOUT for stream following and row position.
export function attachActivityStream(
	element: HTMLElement,
	options: {
		state: () => { working: boolean; maxHeight: number }
		onHeight: (height: number) => void
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const y = motionValue(0)
	const disposeStyle = styleEffect(element, { y })
	let animation: AnimationPlaybackControls | undefined
	let target = Number.NaN
	const sync = () => {
		const height = element.offsetHeight
		options.onHeight(height)
		const state = options.state()
		const next = state.working
			? Math.min(0, Math.max(0, state.maxHeight) - height)
			: 0
		if (target === next && !reduced.matches) return
		target = next
		animation?.stop()
		if (reduced.matches) y.jump(next)
		else animation = animate(y, next, layoutSpring)
	}
	const observer = new ResizeObserver(sync)
	observer.observe(element)
	reduced.addEventListener('change', sync)
	options.onController({ sync })
	sync()
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', sync)
		animation?.stop()
		disposeStyle()
		y.destroy()
	}
}

// The row owner remains Solid's. Only inert display snapshots survive a removed row.
export function attachActivityRows(
	root: HTMLElement,
	options: { initial?: boolean } = {},
) {
	let firstSync = true
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	type Snapshot = {
		top: number
		width: number
		height: number
		node: HTMLElement
	}
	let previous = new Map<string, Snapshot>()
	const animations = new Set<AnimationPlaybackControls>()
	const exits = new Set<HTMLElement>()
	let disposed = false
	const play = (
		node: HTMLElement,
		frames: { opacity?: number[]; y?: number[] },
		options: object,
		done?: () => void,
	) => {
		const animation = animate(node, frames, options)
		animations.add(animation)
		void animation.then(() => {
			animations.delete(animation)
			if (!disposed) done?.()
		})
	}
	const sync = () => {
		if (disposed) return
		const current = new Map<string, Snapshot>()
		for (const node of Array.from(root.children)) {
			if (!(node instanceof HTMLElement) || !node.dataset.activityRow) continue
			const key = node.dataset.activityRow
			const before = previous.get(key)
			const top = node.offsetTop
			if (!reduced.matches) {
				if (!before && (!firstSync || options.initial !== false)) {
					play(node, { opacity: [0, 1] }, { duration: 0.18, ease: easeOut })
					play(node, { y: [6, 0] }, layoutSpring)
				} else if (before && before.top !== top)
					play(node, { y: [before.top - top, 0] }, layoutSpring)
			}
			const snapshot = node.cloneNode(true) as HTMLElement
			snapshot.style.removeProperty('transform')
			snapshot.style.removeProperty('opacity')
			snapshot
				.querySelectorAll('[data-activity-exit]')
				.forEach((node) => node.remove())
			current.set(key, {
				top,
				width: node.offsetWidth,
				height: node.offsetHeight,
				node: snapshot,
			})
		}
		for (const [key, before] of previous) {
			if (current.has(key) || reduced.matches) continue
			const snapshot = before.node
			snapshot.removeAttribute('data-activity-row')
			snapshot.setAttribute('data-activity-exit', '')
			snapshot.setAttribute('aria-hidden', 'true')
			snapshot.inert = true
			// Snapshots never retain IDs or focus targets from the live region.
			snapshot.removeAttribute('id')
			snapshot
				.querySelectorAll('[id]')
				.forEach((node) => node.removeAttribute('id'))
			Object.assign(snapshot.style, {
				position: 'absolute',
				top: `${before.top}px`,
				left: '0',
				width: `${before.width}px`,
				height: `${before.height}px`,
				pointerEvents: 'none',
			})
			exits.add(snapshot)
			root.appendChild(snapshot)
			play(
				snapshot,
				{ opacity: [1, 0], y: [0, -3] },
				{ duration: 0.18, ease: easeOut },
				() => {
					snapshot.remove()
					exits.delete(snapshot)
				},
			)
		}
		previous = current
		firstSync = false
	}
	const clear = () => {
		for (const animation of animations) animation.stop()
		animations.clear()
		for (const node of exits) node.remove()
		exits.clear()
		for (const node of Array.from(root.children))
			if (node instanceof HTMLElement && node.dataset.activityRow) {
				node.style.removeProperty('transform')
				node.style.removeProperty('opacity')
			}
	}
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		childList: true,
		subtree: true,
		characterData: true,
	})
	const resize = new ResizeObserver(sync)
	resize.observe(root)
	reduced.addEventListener('change', clear)
	sync()
	return () => {
		disposed = true
		observer.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', clear)
		clear()
	}
}

export function attachActivityChevron(
	element: HTMLElement,
	options: {
		open: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	const sync = () => {
		animation?.stop()
		if (reduced.matches)
			element.style.transform = `rotate(${options.open() ? 180 : 0}deg)`
		else
			animation = animate(
				element,
				{ rotate: options.open() ? 180 : 0 },
				{ type: 'spring', ...buttonSwapSpring },
			)
	}
	element.style.transform = `rotate(${options.open() ? 180 : 0}deg)`
	reduced.addEventListener('change', sync)
	options.onController({ sync })
	return () => {
		animation?.stop()
		reduced.removeEventListener('change', sync)
	}
}
