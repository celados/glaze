import { animate, type AnimationPlaybackControls } from 'motion'

export const actionItemSpring = {
	type: 'spring',
	stiffness: 460,
	damping: 34,
	mass: 0.62,
} as const
const actionLabelSpring = {
	type: 'spring',
	stiffness: 380,
	damping: 32,
	mass: 0.7,
} as const
export const overflowSpring = {
	type: 'spring',
	stiffness: 220,
	damping: 17,
	mass: 0.85,
} as const
export function attachExpandableLabels(
	root: HTMLElement,
	options: {
		state: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const animations = new Map<HTMLElement, AnimationPlaybackControls>()
	let initialized = false
	const sync = () => {
		const expanded = options.state()
		for (const node of root.querySelectorAll<HTMLElement>(
			'[data-expand-label]',
		)) {
			const content = node.firstElementChild as HTMLElement | null
			if (!content) continue
			const gap = Number(node.dataset.expandGap ?? 8)
			const target = {
				width: expanded ? content.offsetWidth : 0,
				opacity: expanded ? 1 : 0,
				marginLeft: expanded ? gap : 0,
				x:
					expanded ||
					reduced.matches ||
					node.hasAttribute('data-expand-shortcut')
						? 0
						: -4,
				filter:
					expanded ||
					reduced.matches ||
					node.hasAttribute('data-expand-shortcut')
						? 'blur(0px)'
						: 'blur(3px)',
			}
			animations.get(node)?.stop()
			animations.set(
				node,
				animate(
					node,
					target,
					!initialized || reduced.matches ? { duration: 0 } : actionLabelSpring,
				),
			)
		}
		initialized = true
	}
	const observer = new ResizeObserver(sync)
	root
		.querySelectorAll('[data-expand-label] > *')
		.forEach((node) => observer.observe(node))
	const mutations = new MutationObserver(() => {
		root
			.querySelectorAll('[data-expand-label] > *')
			.forEach((node) => observer.observe(node))
		sync()
	})
	mutations.observe(root, { childList: true, subtree: true })
	reduced.addEventListener('change', sync)
	options.onController({ sync })
	sync()
	return () => {
		mutations.disconnect()
		observer.disconnect()
		reduced.removeEventListener('change', sync)
		animations.forEach((animation) => animation.stop())
	}
}
export function attachOverflowGroup(
	root: HTMLElement,
	options: {
		state: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const inner = root.firstElementChild as HTMLElement
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	let initialized = false
	const sync = () => {
		const open = options.state()
		animation?.stop()
		animation = animate(
			root,
			{
				width: open ? inner.offsetWidth : 0,
				marginLeft: open ? Number(root.dataset.gap ?? 6) : 0,
				opacity: open ? 1 : 0,
				filter: open || reduced.matches ? 'blur(0px)' : 'blur(4px)',
			},
			!initialized || reduced.matches ? { duration: 0 } : overflowSpring,
		)
		initialized = true
	}
	const resize = new ResizeObserver(sync)
	resize.observe(inner)
	reduced.addEventListener('change', sync)
	options.onController({ sync })
	sync()
	return () => {
		resize.disconnect()
		reduced.removeEventListener('change', sync)
		animation?.stop()
	}
}
export function attachCompactHighlight(root: HTMLElement) {
	const highlight = root.querySelector<HTMLElement>('[data-compact-highlight]')!
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined,
		initialized = false
	const sync = () => {
		const selected = root.querySelector<HTMLElement>('[data-highlight="true"]')
		if (!selected) {
			highlight.style.opacity = '0'
			return
		}
		const x = selected.offsetLeft,
			y = selected.offsetTop
		animation?.stop()
		highlight.style.opacity = '1'
		animation = animate(
			highlight,
			{ x, y, width: selected.offsetWidth, height: selected.offsetHeight },
			!initialized || reduced.matches ? { duration: 0 } : actionItemSpring,
		)
		initialized = true
	}
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['data-highlight'],
	})
	const resize = new ResizeObserver(sync)
	resize.observe(root)
	Array.from(root.children)
		.filter((node) => node !== highlight)
		.forEach((node) => resize.observe(node))
	reduced.addEventListener('change', sync)
	sync()
	return () => {
		observer.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', sync)
		animation?.stop()
	}
}
