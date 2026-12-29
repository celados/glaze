import { animate, type AnimationPlaybackControls } from 'motion'

import { panelSpring } from '../../shared/presets'
/**
 * SVG geometry remains static; rings enter and the active marks dim
 * independently.
 */
export function attachKnockoutWheel(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const entrances = new Map<SVGElement, AnimationPlaybackControls>(),
		inks = new Map<
			SVGElement,
			{ value: number; animation: AnimationPlaybackControls }
		>()
	const update = () => {
		const nodes = new Set(
			root.querySelectorAll<SVGElement>('[data-wheel-mark],[data-wheel-link]'),
		)
		for (const [node, animation] of entrances)
			if (!nodes.has(node)) {
				animation.stop()
				entrances.delete(node)
			}
		for (const node of nodes) {
			if (entrances.has(node) && !reduced.matches) continue
			entrances.get(node)?.stop()
			const depth = Number(node.dataset.depth),
				link = node.hasAttribute('data-wheel-link')
			entrances.set(
				node,
				animate(
					node,
					link
						? { opacity: reduced.matches ? 1 : [0, 1] }
						: {
								opacity: reduced.matches ? 1 : [0, 1],
								scale: reduced.matches ? 1 : [0.6, 1],
							},
					reduced.matches
						? { duration: 0 }
						: link
							? { duration: 0.3, delay: depth * 0.06 }
							: {
									...panelSpring,
									opacity: { duration: 0.24 },
									delay: depth * 0.06,
								},
				),
			)
		}
		const inkNodes = new Set(
			root.querySelectorAll<SVGElement>('[data-wheel-ink]'),
		)
		for (const [node, record] of inks)
			if (!inkNodes.has(node)) {
				record.animation.stop()
				inks.delete(node)
			}
		for (const node of inkNodes) {
			const value = node.dataset.dimmed === 'true' ? 0.38 : 1,
				previous = inks.get(node)
			if (previous?.value === value && !reduced.matches) continue
			previous?.animation.stop()
			inks.set(node, {
				value,
				animation: animate(
					node,
					{ opacity: value },
					{ duration: !previous || reduced.matches ? 0 : 0.18 },
				),
			})
		}
	}
	const changes = new MutationObserver(update)
	changes.observe(root, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['data-dimmed'],
	})
	reduced.addEventListener('change', update)
	update()
	return () => {
		changes.disconnect()
		reduced.removeEventListener('change', update)
		entrances.forEach((a) => a.stop())
		inks.forEach((r) => r.animation.stop())
	}
}
export function attachWheelCaption(element: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	const update = () => {
		animation?.stop()
		animation = animate(
			element,
			{
				opacity: reduced.matches ? 1 : [0, 1],
				scale: reduced.matches ? 1 : [0.94, 1],
			},
			{ duration: reduced.matches ? 0 : 0.18 },
		)
	}
	reduced.addEventListener('change', update)
	update()
	return () => {
		reduced.removeEventListener('change', update)
		animation?.stop()
	}
}
