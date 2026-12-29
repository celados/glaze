import * as stylex from '@stylexjs/stylex'
import { animate, type AnimationPlaybackControls } from 'motion'

import { buttonSwapSpring, easeOut } from '../../shared/presets'
import { actionSwapStyles as s } from './styles'

export type ActionSwapAnimation = 'blur' | 'roll' | 'cascade'

// The live slot remains owned by its renderer. Only inert paint is cloned for
// measurement and exit, so swapping a label cannot duplicate stateful children.
export function attachActionSwap(root: HTMLElement, icon = false) {
	const current = root.querySelector<HTMLElement>('[data-action-current]')!
	const measure = root.querySelector<HTMLElement>('[data-action-measure]')
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const controls = new Set<AnimationPlaybackControls>()
	const exits = new Set<HTMLElement>()
	let previous = current.cloneNode(true) as HTMLElement
	let key = root.dataset.actionKey
	let kind = root.dataset.actionAnimation
	const cleanClone = (node: HTMLElement) => {
		node.removeAttribute('id')
		node
			.querySelectorAll('[id]')
			.forEach((child) => child.removeAttribute('id'))
		node.removeAttribute('data-action-current')
		node.inert = true
		node.setAttribute('aria-hidden', 'true')
		for (const name of ['transform', 'filter', 'opacity'])
			node.style.removeProperty(name)
		return node
	}
	const measureCurrent = () => {
		if (measure)
			measure.replaceChildren(
				cleanClone(current.cloneNode(true) as HTMLElement),
			)
		// Measurement uses the live content's intrinsic layout, not its animated paint.
		if (measure?.firstElementChild) {
			const clone = measure.firstElementChild as HTMLElement
			clone.className = ''
		}
	}
	const track = (animation: AnimationPlaybackControls, done?: () => void) => {
		controls.add(animation)
		void animation.finished.then(() => {
			controls.delete(animation)
			done?.()
		})
	}
	const clear = () => {
		controls.forEach((animation) => animation.stop())
		controls.clear()
		exits.forEach((node) => node.remove())
		exits.clear()
		for (const name of ['transform', 'filter', 'opacity'])
			current.style.removeProperty(name)
	}
	const sync = () => {
		measureCurrent()
		const changed =
			key !== root.dataset.actionKey || kind !== root.dataset.actionAnimation
		key = root.dataset.actionKey
		kind = root.dataset.actionAnimation
		if (changed && !reduced.matches) {
			const old = cleanClone(previous)
			if (icon)
				old.className = stylex.props(s.iconLayer, s.iconExit).class ?? ''
			root.appendChild(old)
			exits.add(old)
			const blur = kind === 'blur'
			const run = (node: HTMLElement, entering: boolean) => {
				const paint = (progress: number) => {
					node.style.opacity = String(progress)
					node.style.filter = `blur(${Math.max(0, (blur ? 8 : 3) * (1 - progress))}px)`
					if (blur) {
						const minimum = icon ? 0.25 : 0.94
						node.style.transform = `scale(${minimum + (1 - minimum) * progress})`
					} else
						node.style.transform = `translateY(${(entering ? 1 : -1) * (icon ? 12 : 90) * (1 - progress)}${icon ? 'px' : '%'})`
				}
				paint(entering ? 0 : 1)
				// Scalar paint has no queued element render that can resurrect a stopped
				// transform after reduced-motion changes or a renderer reuses this node.
				track(
					animate(entering ? 0 : 1, entering ? 1 : 0, {
						...(blur
							? { duration: 0.2, ease: 'easeInOut' as const }
							: entering
								? { type: 'spring' as const, ...buttonSwapSpring }
								: { duration: 0.14, ease: easeOut }),
						onUpdate: paint,
					}),
					entering
						? undefined
						: () => {
								old.remove()
								exits.delete(old)
							},
				)
			}
			run(old, false)
			run(current, true)
		} else if (reduced.matches) clear()
		previous = cleanClone(current.cloneNode(true) as HTMLElement)
	}
	measureCurrent()
	const observer = new MutationObserver(sync)
	observer.observe(current, {
		childList: true,
		characterData: true,
		subtree: true,
	})
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-action-key', 'data-action-animation'],
	})
	reduced.addEventListener('change', clear)
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', clear)
		clear()
		measure?.replaceChildren()
	}
}
