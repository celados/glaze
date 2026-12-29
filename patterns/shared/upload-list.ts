import {
	animate,
	type AnimationPlaybackControls,
	type ValueAnimationTransition,
} from 'motion'

import { easeOut, layoutSpring } from './presets'
// Source uses sync presence: inert exit paint stays in flow until removal, then following rows glide.
export function attachUploadList(
	root: HTMLElement,
	options: { kind: 'queue' | 'attachment' },
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		positions = new Map<HTMLElement, number>(),
		animations = new Map<HTMLElement, Map<string, AnimationPlaybackControls>>(),
		exits = new Set<HTMLElement>()
	let disposed = false
	const children = () =>
		[...root.children].filter(
			(node): node is HTMLElement =>
				node instanceof HTMLElement && !exits.has(node),
		)
	const record = () => {
		positions.clear()
		for (const node of children()) positions.set(node, node.offsetTop)
	}
	const stop = (node: HTMLElement) => {
		animations.get(node)?.forEach((control) => control.stop())
		animations.delete(node)
	}
	const play = (
		node: HTMLElement,
		key: string,
		transition: ValueAnimationTransition<number>,
		paint: (p: number) => void,
	) => {
		let active = animations.get(node)
		if (!active) {
			active = new Map()
			animations.set(node, active)
		}
		active.get(key)?.stop()
		paint(0)
		const control = animate(0, 1, { ...transition, onUpdate: paint })
		active.set(key, control)
		void control.then(() => {
			if (animations.get(node)?.get(key) === control)
				animations.get(node)?.delete(key)
		})
		return control
	}
	const sync = (records: MutationRecord[]) => {
		if (disposed) return
		const previous = new Map(positions)
		for (const record of records)
			for (const removed of record.removedNodes) {
				if (
					!(removed instanceof HTMLElement) ||
					!previous.has(removed) ||
					exits.has(removed)
				)
					continue
				resize.unobserve(removed)
				stop(removed)
				if (reduce.matches && options.kind === 'attachment') continue
				const snapshot = removed.cloneNode(true) as HTMLElement
				snapshot.inert = true
				snapshot.setAttribute('aria-hidden', 'true')
				snapshot.removeAttribute('id')
				for (const node of snapshot.querySelectorAll('[id]'))
					node.removeAttribute('id')
				snapshot.style.pointerEvents = 'none'
				exits.add(snapshot)
				root.insertBefore(
					snapshot,
					record.nextSibling?.parentNode === root ? record.nextSibling : null,
				)
				const control = play(
					snapshot,
					'exit',
					{ duration: options.kind === 'queue' ? 0.22 : 0.2, ease: easeOut },
					(p) => {
						snapshot.style.opacity = String(1 - p)
						snapshot.style.transform = reduce.matches
							? ''
							: `translateY(${(options.kind === 'queue' ? -6 : -4) * p}px)`
					},
				)
				void control.then(() => {
					if (disposed || !exits.has(snapshot)) return
					snapshot.remove()
					exits.delete(snapshot)
					stop(snapshot)
				})
			}
		for (const node of children()) {
			const old = previous.get(node),
				fresh = old === undefined,
				arrival = Number(node.dataset.arrival ?? -1),
				arriving = options.kind === 'attachment' && arrival >= 0,
				dy = fresh
					? options.kind === 'queue'
						? 8
						: arriving
							? -16
							: 6
					: old - node.offsetTop
			if (!fresh && Math.abs(dy) < 0.01) continue
			stop(node)
			const delay = arriving ? Math.min(arrival, 5) * 0.055 : 0,
				transition =
					arriving && !reduce.matches
						? { ...layoutSpring, delay }
						: { duration: options.kind === 'queue' ? 0.22 : 0.2, ease: easeOut }
			play(node, 'position', transition, (p) => {
				node.style.transform = reduce.matches
					? ''
					: `translateY(${dy * (1 - p)}px) scale(${fresh && arriving ? 0.985 + 0.015 * p : 1})`
			})
			if (fresh)
				play(
					node,
					'opacity',
					{
						duration:
							arriving && !reduce.matches
								? 0.16
								: options.kind === 'queue'
									? 0.22
									: 0.2,
						ease: easeOut,
						delay: reduce.matches ? 0 : delay,
					},
					(p) => {
						node.style.opacity = String(p)
					},
				)
		}
		record()
	}
	const resize = new ResizeObserver(() => sync([])),
		observer = new MutationObserver((records) => {
			sync(records)
			for (const node of children()) resize.observe(node)
		})
	record()
	for (const node of children()) resize.observe(node)
	observer.observe(root, { childList: true })
	const settle = () => {
		for (const node of animations.keys()) stop(node)
		exits.forEach((node) => node.remove())
		exits.clear()
		for (const node of children()) {
			node.style.removeProperty('opacity')
			node.style.removeProperty('transform')
		}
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
