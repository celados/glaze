import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
export type CompactSwapKind =
	| 'blur'
	| 'scale'
	| 'toggle'
	| 'toast-title'
	| 'toast-icon'
type SwapPose = { opacity: number; blur: number; scale: number; y: number }
export function attachCompactSwap(root: HTMLElement, kind: CompactSwapKind) {
	const current = root.querySelector<HTMLElement>(
			'[data-compact-swap-current]',
		)!,
		reduce = matchMedia('(prefers-reduced-motion: reduce)')
	let key = root.dataset.swapKey,
		snapshot = current.cloneNode(true) as HTMLElement,
		disposed = false
	const outgoing = new Set<HTMLElement>(),
		animations = new Map<HTMLElement, AnimationPlaybackControls>(),
		poses = new Map<HTMLElement, SwapPose>()
	const toast = kind === 'toast-title' || kind === 'toast-icon'
	const visible: SwapPose = { opacity: 1, blur: 0, scale: 1, y: 0 }
	const hidden = (enter: boolean): SwapPose => ({
		opacity: 0,
		blur: toast ? 6 : kind === 'blur' ? 3 : 4,
		scale:
			kind === 'toast-icon' ? (enter ? 0.8 : 0.9) : kind === 'scale' ? 0.25 : 1,
		y: toast ? (enter ? 8 : -8) : kind === 'toggle' ? (enter ? -25 : 25) : 0,
	})
	const transition = () =>
		reduce.matches
			? { duration: 0.12 }
			: toast
				? { duration: 0.28, ease: easeOut }
				: kind === 'blur'
					? { duration: 0.18, ease: easeOut }
					: { type: 'spring' as const, duration: 0.3, bounce: 0 }
	const animateSwap = (node: HTMLElement, enter: boolean, from: SwapPose) => {
		// Each live node has one writer. A rapid key change must cancel its prior entry.
		animations.get(node)?.stop()
		const reduced = reduce.matches,
			to = enter ? visible : hidden(false)
		const paint = (progress: number) => {
			const pose: SwapPose = {
				opacity: from.opacity + (to.opacity - from.opacity) * progress,
				blur: from.blur + (to.blur - from.blur) * progress,
				scale: from.scale + (to.scale - from.scale) * progress,
				y: from.y + (to.y - from.y) * progress,
			}
			poses.set(node, pose)
			node.style.opacity = String(pose.opacity)
			if (reduced) return
			node.style.filter = `blur(${pose.blur}px)`
			if (toast)
				node.style.transform = `translateY(${pose.y}px) scale(${pose.scale})`
			if (kind === 'scale') node.style.transform = `scale(${pose.scale})`
			if (kind === 'toggle') node.style.transform = `translateY(${pose.y}px)`
		}
		paint(0)
		// Scalar paint has no deferred element-render cache to resurrect styles after disposal.
		const animation = animate(0, 1, { ...transition(), onUpdate: paint })
		animations.set(node, animation)
		void animation.then(() => {
			if (animations.get(node) !== animation) return
			animations.delete(node)
			if (!enter) {
				node.remove()
				outgoing.delete(node)
				poses.delete(node)
			}
		})
	}
	const settle = () => {
		animations.forEach((animation) => animation.stop())
		animations.clear()
		poses.clear()
		outgoing.forEach((node) => node.remove())
		outgoing.clear()
		// A reusable owner must not inherit an interrupted swap's transform or blur.
		for (const property of ['transform', 'filter', 'opacity'])
			current.style.removeProperty(property)
	}
	const preference = () => settle()
	reduce.addEventListener('change', preference)
	const observer = new MutationObserver(() => {
		if (disposed || key === root.dataset.swapKey) return
		key = root.dataset.swapKey
		const previous = snapshot
		const previousPose = poses.get(current) ?? visible
		animations.get(current)?.stop()
		animations.delete(current)
		previous.removeAttribute('data-compact-swap-current')
		previous.setAttribute('aria-hidden', 'true')
		previous.inert = true
		Object.assign(previous.style, {
			position: 'absolute',
			inset: '0',
			pointerEvents: 'none',
		})
		root.appendChild(previous)
		outgoing.add(previous)
		snapshot = current.cloneNode(true) as HTMLElement
		snapshot.removeAttribute('style')
		// An interrupted incoming label exits from its rendered pose, not a fully visible reset.
		animateSwap(previous, false, previousPose)
		animateSwap(current, true, hidden(true))
	})
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-swap-key'],
	})
	return () => {
		disposed = true
		observer.disconnect()
		reduce.removeEventListener('change', preference)
		settle()
	}
}
