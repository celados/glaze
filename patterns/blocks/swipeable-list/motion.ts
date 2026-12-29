import { animate, type AnimationPlaybackControls } from 'motion'

import {
	swipeElasticPosition,
	swipeReleaseSide,
	swipeReleaseVelocity,
	type SwipeSide,
} from './utils'
const swipeRowSpring = {
	type: 'spring',
	stiffness: 560,
	damping: 48,
	mass: 0.82,
	restDelta: 0.5,
	restSpeed: 8,
} as const
export function attachSwipeableRow(
	root: HTMLElement,
	options: {
		onReveal: (side: SwipeSide | null) => void
		readSide: () => SwipeSide | null
		onStart: () => void
	},
) {
	const surface = root.querySelector<HTMLElement>('[data-swipe-surface]')!,
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let x = 0,
		animation: AnimationPlaybackControls | undefined,
		command = 0,
		pointer: number | undefined,
		startX = 0,
		startY = 0,
		origin = 0,
		dragging = false,
		startSide: SwipeSide | null = null,
		pressed = false,
		suppressClick = false
	let samples: { x: number; time: number }[] = []
	const left = () => Number(root.dataset.leftWidth ?? 0),
		right = () => Number(root.dataset.rightWidth ?? 0),
		side = () =>
			root.dataset.openSide === 'left'
				? 'left'
				: root.dataset.openSide === 'right'
					? 'right'
					: null,
		target = (next = side()) =>
			next === 'left' ? left() : next === 'right' ? -right() : 0
	const paint = (next: number) => {
		x = next
		surface.style.transform = `translateX(${x}px)`
	}
	const settle = (next: number, velocity = 0) => {
		command = next
		animation?.stop()
		if (reduced.matches) {
			paint(next)
			return
		}
		const current = animate(x, next, {
			...swipeRowSpring,
			velocity: swipeReleaseVelocity(velocity),
			onUpdate: paint,
			onComplete: () => {
				if (animation === current) paint(next)
			},
		})
		animation = current
	}
	const releasePointer = () => {
		if (pointer !== undefined) {
			try {
				if (surface.hasPointerCapture(pointer))
					surface.releasePointerCapture(pointer)
			} catch {}
		}
		pointer = undefined
		pressed = false
		dragging = false
		surface.style.removeProperty('user-select')
	}
	const cancel = () => {
		const returnTo = target()
		releasePointer()
		settle(returnTo)
	}
	const down = (event: PointerEvent) => {
		if (
			event.button !== 0 ||
			root.dataset.disabled === 'true' ||
			(event.target instanceof Element &&
				event.target.closest('button,a,input,textarea,select'))
		)
			return
		animation?.stop()
		pointer = event.pointerId
		startX = event.clientX
		startY = event.clientY
		origin = x
		startSide = side()
		pressed = true
		dragging = false
		samples = [{ x: event.clientX, time: event.timeStamp }]
	}
	const move = (event: PointerEvent) => {
		if (!pressed || event.pointerId !== pointer) return
		const dx = event.clientX - startX,
			dy = event.clientY - startY
		if (!dragging) {
			if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return
			if (event.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx)) {
				cancel()
				return
			}
			dragging = true
			options.onStart()
			surface.style.userSelect = 'none'
			try {
				surface.setPointerCapture(event.pointerId)
			} catch {}
		}
		if (event.cancelable) event.preventDefault()
		paint(swipeElasticPosition(origin + dx, left(), right()))
		samples.push({ x: event.clientX, time: event.timeStamp })
		samples = samples.filter((sample) => event.timeStamp - sample.time <= 100)
	}
	const up = (event: PointerEvent) => {
		if (!pressed || event.pointerId !== pointer) return
		if (!dragging) {
			releasePointer()
			settle(target())
			return
		}
		const first = samples[0],
			velocity =
				first && event.timeStamp > first.time
					? ((event.clientX - first.x) / (event.timeStamp - first.time)) * 1000
					: 0
		const next = swipeReleaseSide({
			position: x,
			velocity,
			openSide: startSide,
			leftWidth: left(),
			rightWidth: right(),
			threshold: Number(root.dataset.threshold ?? 34),
		})
		suppressClick = true
		releasePointer()
		options.onReveal(next)
		// Controlled consumers may reject the request; settle to their committed value.
		settle(target(options.readSide()), velocity)
	}
	const pointerCancel = (event: PointerEvent) => {
		if (event.pointerId === pointer) cancel()
	}
	const click = (event: MouseEvent) => {
		if (!suppressClick) return
		suppressClick = false
		event.preventDefault()
		event.stopPropagation()
	}
	const key = (event: KeyboardEvent) => {
		if (event.target !== surface || root.dataset.disabled === 'true') return
		let next: SwipeSide | null | undefined
		if (event.key === 'ArrowRight' && left()) next = 'left'
		if (event.key === 'ArrowLeft' && right()) next = 'right'
		if (event.key === 'Escape') next = null
		if (next !== undefined) {
			event.preventDefault()
			options.onReveal(next)
			settle(target(options.readSide()))
		}
	}
	const sync = () => {
		if (root.dataset.disabled === 'true' && pressed) cancel()
		if (!dragging && command !== target()) settle(target())
	}
	const preference = () => {
		if (pressed) releasePointer()
		settle(target())
	}
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		attributes: true,
		attributeFilter: [
			'data-open-side',
			'data-left-width',
			'data-right-width',
			'data-disabled',
		],
	})
	surface.addEventListener('pointerdown', down)
	window.addEventListener('pointermove', move, { passive: false })
	window.addEventListener('pointerup', up)
	window.addEventListener('pointercancel', pointerCancel)
	surface.addEventListener('lostpointercapture', pointerCancel)
	surface.addEventListener('click', click, true)
	surface.addEventListener('keydown', key)
	reduced.addEventListener('change', preference)
	sync()
	return () => {
		observer.disconnect()
		surface.removeEventListener('pointerdown', down)
		window.removeEventListener('pointermove', move)
		window.removeEventListener('pointerup', up)
		window.removeEventListener('pointercancel', pointerCancel)
		surface.removeEventListener('lostpointercapture', pointerCancel)
		surface.removeEventListener('click', click, true)
		surface.removeEventListener('keydown', key)
		reduced.removeEventListener('change', preference)
		releasePointer()
		animation?.stop()
		surface.style.removeProperty('transform')
	}
}
