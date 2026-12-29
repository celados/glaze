import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
export const SWAP_DRAWER_EASE = [0.32, 0.72, 0, 1] as const
export function attachSwapFlip(node: HTMLElement) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)')
	let rotation = Number(node.dataset.rotation ?? 0),
		scale = 1,
		rotateAnimation: AnimationPlaybackControls | undefined,
		pressAnimation: AnimationPlaybackControls | undefined
	const paint = () => {
		node.style.transform = reduce.matches
			? ''
			: `rotate(${rotation}deg) scale(${scale})`
	}
	const sync = () => {
		rotateAnimation?.stop()
		const target = Number(node.dataset.rotation ?? 0)
		if (reduce.matches) {
			rotation = target
			paint()
		} else
			rotateAnimation = animate(rotation, target, {
				type: 'spring',
				stiffness: 380,
				damping: 26,
				mass: 0.6,
				onUpdate: (value) => {
					rotation = value
					paint()
				},
			})
	}
	const press = (down: boolean) => {
		pressAnimation?.stop()
		if (reduce.matches) return
		pressAnimation = animate(scale, down ? 0.9 : 1, {
			type: 'spring',
			stiffness: 380,
			damping: 26,
			mass: 0.6,
			onUpdate: (value) => {
				scale = value
				paint()
			},
		})
	}
	const down = (event: PointerEvent) => {
			if (event.button === 0) press(true)
		},
		up = () => press(false),
		keyDown = (event: KeyboardEvent) => {
			if (event.key === ' ' || event.key === 'Enter') press(true)
		}
	node.addEventListener('pointerdown', down)
	node.addEventListener('keydown', keyDown)
	node.addEventListener('keyup', up)
	node.addEventListener('blur', up)
	window.addEventListener('pointerup', up)
	window.addEventListener('pointercancel', up)
	const observer = new MutationObserver(sync)
	observer.observe(node, {
		attributes: true,
		attributeFilter: ['data-rotation'],
	})
	const preference = () => {
		rotateAnimation?.stop()
		pressAnimation?.stop()
		rotation = Number(node.dataset.rotation ?? 0)
		scale = 1
		paint()
	}
	reduce.addEventListener('change', preference)
	paint()
	return () => {
		observer.disconnect()
		reduce.removeEventListener('change', preference)
		rotateAnimation?.stop()
		pressAnimation?.stop()
		node.removeEventListener('pointerdown', down)
		node.removeEventListener('keydown', keyDown)
		node.removeEventListener('keyup', up)
		node.removeEventListener('blur', up)
		window.removeEventListener('pointerup', up)
		window.removeEventListener('pointercancel', up)
		node.style.removeProperty('transform')
	}
}
export function attachSwapQuote(root: HTMLElement) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		value = root.querySelector<HTMLElement>('[data-swap-quote-value]'),
		spinner = root.querySelector<HTMLElement>('[data-swap-spinner]')
	let progress = root.dataset.quoting === 'true' ? 1 : 0,
		animation: AnimationPlaybackControls | undefined,
		spin: AnimationPlaybackControls | undefined
	const paint = (p: number) => {
		progress = p
		if (value) {
			value.style.opacity = String(1 - 0.45 * p)
			value.style.filter = reduce.matches ? '' : `blur(${2 * p}px)`
		}
		if (spinner) {
			spinner.style.opacity = String(p)
			spinner.style.display = p === 0 ? 'none' : ''
			spinner.style.transform = reduce.matches
				? ''
				: `scale(${0.85 + 0.15 * p})`
		}
	}
	const sync = () => {
		animation?.stop()
		const target = root.dataset.quoting === 'true' ? 1 : 0
		animation = animate(progress, target, {
			duration: value ? 0.18 : 0.14,
			ease: easeOut,
			onUpdate: paint,
		})
		spin?.stop()
		if (spinner && target && !reduce.matches) {
			const icon = spinner.firstElementChild as HTMLElement | null
			if (icon)
				spin = animate(0, 360, {
					duration: 1,
					repeat: Infinity,
					ease: 'linear',
					onUpdate: (value) => {
						if (reduce.matches) {
							spin?.stop()
							icon.style.transform = ''
							return
						}
						icon.style.transform = `rotate(${value}deg)`
					},
				})
		}
	}
	paint(progress)
	sync()
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-quoting'],
	})
	const preference = () => {
		animation?.stop()
		spin?.stop()
		paint(root.dataset.quoting === 'true' ? 1 : 0)
		const icon = spinner?.firstElementChild as HTMLElement | null
		icon?.style.removeProperty('transform')
		if (!reduce.matches) sync()
	}
	reduce.addEventListener('change', preference)
	return () => {
		observer.disconnect()
		reduce.removeEventListener('change', preference)
		animation?.stop()
		spin?.stop()
		for (const node of [
			value,
			spinner,
			spinner?.firstElementChild as HTMLElement | null,
		])
			if (node)
				for (const prop of ['opacity', 'transform', 'filter', 'display'])
					node.style.removeProperty(prop)
	}
}
export function attachSwapDestination(root: HTMLElement) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		panel = root.querySelector<HTMLElement>('[data-swap-destination]')!,
		body = panel.firstElementChild as HTMLElement,
		arrow = root.querySelector<HTMLElement>('[data-swap-dest-chevron]')!
	let progress = root.dataset.open === 'true' ? 1 : 0,
		animation: AnimationPlaybackControls | undefined
	const paint = (p: number) => {
		progress = p
		const open = root.dataset.open === 'true'
		panel.style.height = reduce.matches
			? open
				? 'auto'
				: '0px'
			: `${body.offsetHeight * p}px`
		panel.style.opacity = String(p)
		panel.hidden = p === 0 && !open
		panel.inert = !open
		arrow.style.transform = reduce.matches ? '' : `rotate(${180 * p}deg)`
	}
	const sync = () => {
		animation?.stop()
		panel.hidden = false
		const target = root.dataset.open === 'true' ? 1 : 0
		panel.inert = !target
		paint(progress)
		animation = animate(progress, target, {
			duration: 0.22,
			ease: easeOut,
			onUpdate: paint,
		})
		if (target) panel.querySelector('input')?.focus({ preventScroll: true })
	}
	paint(progress)
	const observer = new MutationObserver(sync)
	observer.observe(root, { attributes: true, attributeFilter: ['data-open'] })
	const resize = new ResizeObserver(() => paint(progress))
	resize.observe(body)
	const preference = () => {
		animation?.stop()
		paint(root.dataset.open === 'true' ? 1 : 0)
	}
	reduce.addEventListener('change', preference)
	return () => {
		animation?.stop()
		observer.disconnect()
		resize.disconnect()
		reduce.removeEventListener('change', preference)
		for (const prop of ['height', 'opacity']) panel.style.removeProperty(prop)
		arrow.style.removeProperty('transform')
	}
}
export function attachSwapWait(
	root: HTMLElement,
	options: { display: () => void; scale?: boolean },
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)')
	let key = root.dataset.swapKey,
		animation: AnimationPlaybackControls | undefined,
		version = 0,
		visible = root.dataset.empty !== 'true'
	const paint = (p: number) => {
		root.style.opacity = String(p)
		root.style.transform =
			options.scale && !reduce.matches ? `scale(${0.7 + 0.3 * p})` : ''
	}
	paint(visible ? 1 : 0)
	const enter = () => {
		visible = root.dataset.empty !== 'true'
		paint(0)
		if (visible)
			animation = animate(0, 1, {
				duration: 0.14,
				ease: easeOut,
				onUpdate: paint,
			})
	}
	const observer = new MutationObserver(() => {
		if (key === root.dataset.swapKey) return
		key = root.dataset.swapKey
		const own = ++version
		animation?.stop()
		animation = animate(Number(root.style.opacity || 1), 0, {
			duration: 0.14,
			ease: easeOut,
			onUpdate: paint,
			onComplete: () => {
				if (own !== version) return
				options.display()
				enter()
			},
		})
	})
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-swap-key'],
	})
	const preference = () => {
		++version
		animation?.stop()
		options.display()
		visible = root.dataset.empty !== 'true'
		paint(visible ? 1 : 0)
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
