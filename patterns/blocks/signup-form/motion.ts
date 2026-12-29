import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
export function attachSignUp(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const nodes = [...root.querySelectorAll<HTMLElement>('[data-form-presence]')]
	const bars = [...root.querySelectorAll<HTMLElement>('[data-strength-bar]')]
	const progress = new Map<HTMLElement, number>(),
		targets = new Map<HTMLElement, boolean>(),
		animations = new Map<HTMLElement, AnimationPlaybackControls>()
	let initial = true
	const sync = () => {
		const strength = nodes.find(
			(node) => node.dataset.formPresence === 'strength',
		)
		const mountingStrength =
			strength?.dataset.present === 'true' && strength.style.display === 'none'
		for (const node of nodes) {
			const present = node.dataset.present === 'true'
			if (node.dataset.formPresence !== 'strength' && (present || initial))
				node.textContent = node.dataset.message ?? ''
			if (targets.get(node) === present && !reduced.matches) continue
			targets.set(node, present)
			animations.get(node)?.stop()
			const kind = node.dataset.formPresence
			const paint = (p: number) => {
				progress.set(node, p)
				node.style.opacity = `${p}`
				node.style.transform = reduced.matches
					? ''
					: `translateY(${-4 * (1 - p)}px)`
				node.style.filter =
					kind === 'terms' && !reduced.matches ? `blur(${4 * (1 - p)}px)` : ''
			}
			if (present) {
				node.style.display = ''
				node.removeAttribute('aria-hidden')
			} else node.setAttribute('aria-hidden', 'true')
			if (initial) {
				paint(present ? 1 : 0)
				node.style.display = present ? '' : 'none'
			} else
				animations.set(
					node,
					animate(progress.get(node) ?? 0, present ? 1 : 0, {
						duration: kind === 'strength' ? 0.18 : 0.2,
						ease: kind === 'strength' ? easeOut : [0.42, 0, 0.58, 1],
						onUpdate: paint,
						onComplete: () => {
							if (!present) node.style.display = 'none'
						},
					}),
				)
		}
		for (const bar of bars) {
			const present = bar.dataset.filled === 'true'
			if (targets.get(bar) === present && !reduced.matches) continue
			targets.set(bar, present)
			animations.get(bar)?.stop()
			const paint = (p: number) => {
				progress.set(bar, p)
				bar.style.transform = `scaleX(${p})`
			}
			// The source mounts fills with initial=false when the meter first appears.
			if (initial || reduced.matches || mountingStrength) paint(present ? 1 : 0)
			else
				animations.set(
					bar,
					animate(progress.get(bar) ?? 0, present ? 1 : 0, {
						type: 'spring',
						stiffness: 360,
						damping: 32,
						mass: 0.6,
						onUpdate: paint,
					}),
				)
		}
		initial = false
	}
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		subtree: true,
		attributes: true,
		attributeFilter: ['data-present', 'data-filled', 'data-message'],
	})
	reduced.addEventListener('change', sync)
	sync()
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', sync)
		for (const animation of animations.values()) animation.stop()
	}
}
