import { animate, type AnimationPlaybackControls } from 'motion'

import { layoutSpring, buttonSpring } from '../../shared/presets'
// Scheduler's source uses popLayout: removed fields become inert paint, keeping live inputs singly owned.
export function attachSchedulerList(
	root: HTMLElement,
	options: { ranges?: boolean } = {},
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		positions = new Map<
			HTMLElement,
			{ top: number; left: number; width: number; height: number }
		>(),
		controls = new Map<HTMLElement, AnimationPlaybackControls>(),
		exits = new Set<HTMLElement>()
	let disposed = false
	const children = () =>
		[...root.children].filter(
			(node): node is HTMLElement =>
				node instanceof HTMLElement && !exits.has(node),
		)
	const record = () => {
		positions.clear()
		for (const node of children())
			positions.set(node, {
				top: node.offsetTop,
				left: node.offsetLeft,
				width: node.offsetWidth,
				height: node.offsetHeight,
			})
	}
	const play = (
		node: HTMLElement,
		fromY: number,
		fromOpacity: number,
		toOpacity: number,
		fromBlur: number,
		toBlur: number,
		exit = false,
	) => {
		controls.get(node)?.stop()
		const paint = (p: number) => {
			node.style.opacity = String(fromOpacity + (toOpacity - fromOpacity) * p)
			node.style.transform = reduce.matches
				? ''
				: `translateY(${fromY * (1 - p) + (exit ? -4 * p : 0)}px)`
			node.style.filter = reduce.matches
				? ''
				: `blur(${fromBlur + (toBlur - fromBlur) * p}px)`
		}
		paint(0)
		const control = animate(0, 1, { ...layoutSpring, onUpdate: paint })
		controls.set(node, control)
		void control.then(() => {
			if (controls.get(node) !== control) return
			controls.delete(node)
			if (exit) {
				exits.delete(node)
				node.remove()
			}
		})
	}
	const sync = (records: MutationRecord[]) => {
		if (disposed) return
		const old = new Map(positions)
		for (const record of records)
			for (const removed of record.removedNodes) {
				if (
					!(removed instanceof HTMLElement) ||
					!old.has(removed) ||
					!options.ranges
				)
					continue
				resize.unobserve(removed)
				controls.get(removed)?.stop()
				controls.delete(removed)
				const rect = old.get(removed)!,
					snapshot = removed.cloneNode(true) as HTMLElement
				snapshot.inert = true
				snapshot.setAttribute('aria-hidden', 'true')
				snapshot.removeAttribute('id')
				for (const node of snapshot.querySelectorAll('[id]'))
					node.removeAttribute('id')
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
				play(snapshot, 0, 1, 0, 0, removed.dataset.schedulerRange ? 4 : 0, true)
			}
		for (const node of children()) {
			const prior = old.get(node),
				dy = prior
					? prior.top - node.offsetTop
					: node.dataset.schedulerRange
						? -6
						: -4
			if (!prior && options.ranges)
				play(node, dy, 0, 1, node.dataset.schedulerRange ? 4 : 0, 0)
			else if (prior && Math.abs(dy) > 0.01) play(node, dy, 1, 1, 0, 0)
			resize.observe(node)
		}
		record()
	}
	const resize = new ResizeObserver(() => sync([])),
		observer = new MutationObserver(sync)
	record()
	children().forEach((node) => resize.observe(node))
	observer.observe(root, { childList: true })
	const settle = () => {
		controls.forEach((control) => control.stop())
		controls.clear()
		exits.forEach((node) => node.remove())
		exits.clear()
		for (const node of children())
			for (const key of ['transform', 'filter', 'opacity'])
				node.style.removeProperty(key)
		record()
	}
	reduce.addEventListener('change', settle)
	return () => {
		disposed = true
		observer.disconnect()
		resize.disconnect()
		reduce.removeEventListener('change', settle)
		settle()
	}
}
export function attachSchedulerCopy(root: HTMLElement) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		layers = [...root.querySelectorAll<HTMLElement>('[data-copy-state]')],
		controls = new Map<HTMLElement, AnimationPlaybackControls>(),
		values = new Map(
			layers.map((node) => [
				node,
				node.dataset.copyState === root.dataset.copied ? 1 : 0,
			]),
		)
	const paint = (node: HTMLElement, value: number) => {
		values.set(node, value)
		node.style.opacity = String(value)
		node.style.transform = reduce.matches ? '' : `scale(${0.5 + 0.5 * value})`
		node.setAttribute(
			'aria-hidden',
			String(node.dataset.copyState !== root.dataset.copied),
		)
	}
	const sync = (instant = false) => {
		for (const node of layers) {
			controls.get(node)?.stop()
			const from = values.get(node) ?? 0,
				to = node.dataset.copyState === root.dataset.copied ? 1 : 0
			if (instant) paint(node, to)
			else
				controls.set(
					node,
					animate(from, to, {
						type: 'spring',
						...buttonSpring,
						onUpdate: (value) => paint(node, value),
					}),
				)
		}
	}
	sync(true)
	const observer = new MutationObserver(() => sync())
	observer.observe(root, { attributes: true, attributeFilter: ['data-copied'] })
	const preference = () => sync(true)
	reduce.addEventListener('change', preference)
	return () => {
		observer.disconnect()
		reduce.removeEventListener('change', preference)
		controls.forEach((control) => control.stop())
		for (const node of layers) {
			node.style.removeProperty('opacity')
			node.style.removeProperty('transform')
		}
	}
}
