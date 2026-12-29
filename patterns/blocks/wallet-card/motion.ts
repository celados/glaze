import {
	animate,
	type AnimationPlaybackControls,
	type ValueAnimationTransition,
} from 'motion'

import { easeOut } from '../../shared/presets'
type Frame = { left: number; top: number; width: number; height: number }
export function attachWalletPanel(
	root: HTMLElement,
	options: { kind: 'account' | 'search'; onClose: () => void },
) {
	const trigger = root.querySelector<HTMLElement>('[data-wallet-trigger]')!,
		panel = root.querySelector<HTMLElement>('[data-wallet-panel]')!,
		body = panel.querySelector<HTMLElement>('[data-wallet-body]')!,
		header = root.closest<HTMLElement>('[data-wallet-header]')!,
		reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		animations = new Map<Element, AnimationPlaybackControls>()
	let open = root.dataset.open === 'true',
		disposed = false,
		version = 0,
		current: Frame | undefined,
		morph: AnimationPlaybackControls | undefined,
		heightMorph: AnimationPlaybackControls | undefined,
		glide: AnimationPlaybackControls | undefined,
		glidePosition: { left: number; top: number } | undefined,
		arm: ReturnType<typeof setTimeout> | undefined,
		rovingIndex = -1
	const closed = (): Frame => ({
		left: trigger.offsetLeft,
		top: trigger.offsetTop,
		width: trigger.offsetWidth,
		height: trigger.offsetHeight,
	})
	const expanded = (): Frame => ({
		left: -8,
		top: 0,
		width: header.clientWidth + 16,
		height: body.offsetHeight + 2,
	})
	const draw = (frame: Frame) => {
		current = frame
		Object.assign(panel.style, {
			left: `${frame.left}px`,
			top: `${frame.top}px`,
			width: `${frame.width}px`,
			height: `${frame.height}px`,
			right: 'auto',
		})
		paintGlide()
	}
	const paintGlide = () => {
		if (!current || !glidePosition || options.kind !== 'search') return
		for (const node of panel.querySelectorAll<HTMLElement>(
			'[data-wallet-glide]',
		))
			node.style.transform = reduce.matches
				? ''
				: `translate(${glidePosition.left - current.left}px, ${glidePosition.top - current.top}px)`
	}
	const settle = () => {
		morph?.stop()
		heightMorph?.stop()
		glide?.stop()
		animations.forEach((animation) => animation.stop())
		animations.clear()
		clearTimeout(arm)
		glidePosition = undefined
		draw(open ? expanded() : closed())
		panel.hidden = !open
		trigger.style.visibility = open ? 'hidden' : ''
		panel.inert = !open
		panel.style.pointerEvents = open ? '' : 'none'
		body.style.opacity = open ? '1' : '0'
		for (const node of panel.querySelectorAll<HTMLElement>(
			'[data-wallet-item], [data-wallet-glide], [data-wallet-chevron]',
		)) {
			node.style.removeProperty('transform')
			node.style.removeProperty('filter')
			node.style.removeProperty('opacity')
		}
		if (open) {
			panel.dataset.armed = 'true'
			const arrow = panel.querySelector<HTMLElement>('[data-wallet-chevron]')
			if (arrow && !reduce.matches) arrow.style.transform = 'rotate(180deg)'
		}
	}
	const playNode = (
		node: HTMLElement,
		paint: (value: number) => void,
		transition: ValueAnimationTransition<number>,
	) => {
		animations.get(node)?.stop()
		paint(0)
		const animation = animate(0, 1, { ...transition, onUpdate: paint })
		animations.set(node, animation)
		return animation
	}
	const sync = () => {
		const next = root.dataset.open === 'true'
		if (next === open) return
		open = next
		const own = ++version
		morph?.stop()
		heightMorph?.stop()
		glide?.stop()
		clearTimeout(arm)
		panel.hidden = false
		panel.inert = !open
		panel.style.pointerEvents = open ? '' : 'none'
		panel.dataset.armed = 'false'
		trigger.style.visibility = 'hidden'
		if (reduce.matches) {
			settle()
			if (open)
				panel
					.querySelector<HTMLInputElement>('input')
					?.focus({ preventScroll: true })
			return
		}
		const from = current ?? closed(),
			to = open ? expanded() : closed()
		priorHeight = to.height
		priorWidth = to.width
		if (options.kind === 'search') {
			const start = glidePosition ?? { left: from.left, top: from.top }
			glidePosition = start
			// Source search-bar.tsx keeps text/icon motion critically damped while the shell bounces.
			glide = animate(0, 1, {
				type: 'spring',
				duration: 0.5,
				bounce: 0,
				onUpdate: (p) => {
					glidePosition = {
						left: start.left + (to.left - start.left) * p,
						top: start.top + (to.top - start.top) * p,
					}
					paintGlide()
				},
			})
		}
		draw(from)
		heightMorph = animate(from.height, to.height, {
			type: 'spring',
			duration: 0.5,
			bounce: 0.22,
			onUpdate: (height) => draw({ ...current!, height }),
		})
		morph = animate(0, 1, {
			type: 'spring',
			duration: 0.5,
			bounce: 0.22,
			onUpdate: (p) =>
				draw({
					left: from.left + (to.left - from.left) * p,
					top: from.top + (to.top - from.top) * p,
					width: from.width + (to.width - from.width) * p,
					height: current?.height ?? from.height,
				}),
			onComplete: () => {
				if (disposed || own !== version) return
				if (!open) {
					panel.hidden = true
					trigger.style.visibility = ''
				}
			},
		})
		playNode(
			body,
			(p) => {
				body.style.opacity = String(open ? p : 1 - p)
			},
			{ duration: open ? 0.15 : 0.12, delay: open ? 0.12 : 0, ease: easeOut },
		)
		if (open) {
			const items = [
				...panel.querySelectorAll<HTMLElement>('[data-wallet-item]'),
			]
			items.forEach((node, index) => {
				void playNode(
					node,
					(p) => {
						node.style.opacity = String(p)
						node.style.transform = `translateY(${-6 * (1 - p)}px)`
						node.style.filter = `blur(${3 * (1 - p)}px)`
					},
					{
						type: 'spring',
						stiffness: 100,
						damping: 10,
						delay: 0.12 + index * 0.035,
					},
				)
			})
			arm = setTimeout(
				() => {
					if (open) panel.dataset.armed = 'true'
				},
				options.kind === 'account' ? 280 : 260,
			)
			panel
				.querySelector<HTMLInputElement>('input')
				?.focus({ preventScroll: true })
		}
		const arrow = panel.querySelector<HTMLElement>('[data-wallet-chevron]')
		if (arrow)
			playNode(
				arrow,
				(p) => {
					arrow.style.transform = `rotate(${open ? 180 * p : 180 * (1 - p)}deg)`
				},
				{ type: 'spring', duration: 0.5, bounce: 0.22 },
			)
	}
	const mutation = new MutationObserver(sync)
	mutation.observe(root, { attributes: true, attributeFilter: ['data-open'] })
	let priorHeight = 0,
		priorWidth = 0
	const resize = new ResizeObserver(() => {
		if (disposed) return
		if (!open) {
			if (panel.hidden) draw(closed())
			return
		}
		const next = expanded()
		if (reduce.matches) {
			settle()
			priorWidth = next.width
			priorHeight = next.height
			return
		}
		if (Math.abs(next.width - priorWidth) >= 0.1) {
			priorWidth = next.width
			const from = current ?? next
			morph?.stop()
			morph = animate(0, 1, {
				type: 'spring',
				duration: 0.5,
				bounce: 0.22,
				onUpdate: (p) =>
					draw({
						...current!,
						left: from.left + (next.left - from.left) * p,
						top: from.top + (next.top - from.top) * p,
						width: from.width + (next.width - from.width) * p,
					}),
			})
		}
		if (Math.abs(next.height - priorHeight) < 0.1) return
		priorHeight = next.height
		// Filtering changes only height; it must not cancel the horizontal trigger morph.
		heightMorph?.stop()
		heightMorph = animate(current?.height ?? next.height, next.height, {
			type: 'spring',
			duration: 0.5,
			bounce: 0.22,
			onUpdate: (height) => draw({ ...current!, height }),
		})
	})
	resize.observe(body)
	resize.observe(header)
	resize.observe(trigger)
	const outside = (event: PointerEvent) => {
		if (open && !root.contains(event.target as Node)) options.onClose()
	}
	const key = (event: KeyboardEvent) => {
		if (!open) return
		if (event.key === 'Escape') {
			event.preventDefault()
			options.onClose()
			trigger.focus({ preventScroll: true })
		}
		if (
			options.kind === 'account' &&
			['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
		) {
			event.preventDefault()
			const list = [...panel.querySelectorAll<HTMLElement>('[role="option"]')]
			if (!list.length) return
			rovingIndex =
				event.key === 'Home'
					? 0
					: event.key === 'End'
						? list.length - 1
						: (rovingIndex +
								(event.key === 'ArrowDown' ? 1 : -1) +
								list.length) %
							list.length
			list[rovingIndex]?.focus()
		}
	}
	window.addEventListener('pointerdown', outside, true)
	document.addEventListener('keydown', key)
	const preference = () => {
		++version
		settle()
	}
	reduce.addEventListener('change', preference)
	settle()
	return () => {
		disposed = true
		++version
		mutation.disconnect()
		resize.disconnect()
		clearTimeout(arm)
		morph?.stop()
		heightMorph?.stop()
		glide?.stop()
		animations.forEach((animation) => animation.stop())
		window.removeEventListener('pointerdown', outside, true)
		document.removeEventListener('keydown', key)
		reduce.removeEventListener('change', preference)
		trigger.style.removeProperty('visibility')
		for (const node of [
			panel,
			body,
			...panel.querySelectorAll<HTMLElement>(
				'[data-wallet-item], [data-wallet-chevron]',
			),
		])
			for (const property of [
				'transform',
				'filter',
				'opacity',
				'left',
				'top',
				'width',
				'height',
				'right',
				'pointer-events',
			])
				node.style.removeProperty(property)
	}
}
export function attachWalletPing(node: HTMLElement) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	const sync = () => {
		animation?.stop()
		if (reduce.matches) {
			node.style.opacity = '0'
			node.style.transform = ''
			return
		}
		animation = animate(0, 1, {
			duration: 1,
			repeat: Infinity,
			ease: [0, 0, 0.2, 1],
			onUpdate: (p) => {
				if (reduce.matches) {
					animation?.stop()
					node.style.opacity = '0'
					node.style.transform = ''
					return
				}
				node.style.transform = `scale(${1 + p})`
				node.style.opacity = String(0.6 * (1 - p))
			},
		})
	}
	sync()
	reduce.addEventListener('change', sync)
	return () => {
		animation?.stop()
		reduce.removeEventListener('change', sync)
		node.style.removeProperty('opacity')
		node.style.removeProperty('transform')
	}
}
// A retained display owner implements source mode=wait without duplicating interactive nodes.
export function attachWalletDelta(
	root: HTMLElement,
	options: { onDisplay: () => void },
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined,
		key = root.dataset.deltaKey,
		version = 0
	const paint = (p: number, exit = false) => {
		root.style.opacity = String(exit ? 1 - p : p)
		root.style.transform = reduce.matches
			? ''
			: `translateY(${exit ? -6 * p : 6 * (1 - p)}px) scale(${exit ? 1 - 0.1 * p : 0.9 + 0.1 * p})`
	}
	const enter = () => {
		paint(0)
		animation = animate(0, 1, {
			duration: 0.2,
			ease: easeOut,
			onUpdate: (p) => paint(p),
		})
	}
	enter()
	const observer = new MutationObserver(() => {
		if (key === root.dataset.deltaKey) return
		key = root.dataset.deltaKey
		const own = ++version
		animation?.stop()
		animation = animate(0, 1, {
			duration: 0.2,
			ease: easeOut,
			onUpdate: (p) => paint(p, true),
			onComplete: () => {
				if (own !== version) return
				options.onDisplay()
				enter()
			},
		})
	})
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-delta-key'],
	})
	const preference = () => {
		++version
		animation?.stop()
		options.onDisplay()
		root.style.opacity = '1'
		root.style.transform = ''
	}
	reduce.addEventListener('change', preference)
	return () => {
		++version
		animation?.stop()
		observer.disconnect()
		reduce.removeEventListener('change', preference)
		root.style.removeProperty('opacity')
		root.style.removeProperty('transform')
	}
}
