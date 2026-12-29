import {
	animate,
	springValue,
	type AnimationPlaybackControlsWithThen,
} from 'motion'

import { attachButtonMotion } from '../../shared/button.motion'
const continuitySpring = {
	stiffness: 220,
	damping: 17,
	mass: 0.85,
} as const
export function attachExpandableControl(
	root: HTMLElement,
	kind: 'button' | 'chip',
	exited: () => void,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		width = springValue(root.getBoundingClientRect().width, continuitySpring)
	let label: HTMLElement | null = null,
		labelAnimation: AnimationPlaybackControlsWithThen | undefined,
		previous: boolean | undefined,
		generation = 0,
		initial = true,
		disposed = false
	const stopWidth = width.on('change', (value) => {
		root.style.width = `${value}px`
	})
	const update = () => {
		const open = root.dataset.expanded === 'true',
			next = root.querySelector<HTMLElement>('[data-expandable-reveal]')
		if (next !== label) {
			previous = undefined
			label = next
			resize.disconnect()
			if (label) resize.observe(label)
		}
		const before = width.get()
		root.style.width = ''
		if (kind === 'button' && label) {
			const left = label.offsetLeft
			label.style.position = open ? 'relative' : 'absolute'
			label.style.left = open ? '' : `${left}px`
		}
		const target = root.getBoundingClientRect().width
		root.style.width = `${before}px`
		if (initial || reduced.matches) {
			width.jump(target)
			root.style.width = `${target}px`
		} else width.set(target)
		if (previous === open && !initial) return
		previous = open
		labelAnimation?.stop()
		const current = ++generation
		if (label) {
			if (!initial && open && kind === 'button') {
				label.style.opacity = '0'
				label.style.filter = reduced.matches ? 'none' : 'blur(4px)'
			}
			labelAnimation = animate(
				label,
				{
					opacity: open ? 1 : 0,
					filter: reduced.matches
						? 'blur(0px)'
						: open
							? 'blur(0px)'
							: 'blur(4px)',
				},
				{
					type: 'spring',
					...continuitySpring,
					duration: initial || reduced.matches ? 0 : undefined,
				},
			)
			void labelAnimation.then(() => {
				if (current === generation && !open && kind === 'button') exited()
			})
		}
		initial = false
	}
	const resize = new ResizeObserver(() => {
			update()
		}),
		mutation = new MutationObserver(update)
	mutation.observe(root, {
		attributes: true,
		attributeFilter: ['data-expanded'],
		childList: true,
		subtree: true,
	})
	const policy = () => {
		previous = undefined
		update()
	}
	reduced.addEventListener('change', policy)
	document.fonts.addEventListener('loadingdone', update)
	void document.fonts.ready.then(() => {
		if (!disposed) update()
	})
	const pressRoot =
			kind === 'button'
				? root
				: root.querySelector<HTMLElement>('[data-expandable-action]')!,
		press = attachButtonMotion(pressRoot, {
			pressScale: () => 0.97,
			hoverScale: () => 1,
			ripple: () => false,
			spring: continuitySpring,
		})
	update()
	return () => {
		disposed = true
		generation++
		document.fonts.removeEventListener('loadingdone', update)
		mutation.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', policy)
		stopWidth()
		width.destroy()
		labelAnimation?.stop()
		press()
	}
}
