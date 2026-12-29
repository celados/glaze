import { animate, motionValue } from 'motion'

import {
	panelSpring,
	buttonSwapSpring,
	easeOut,
	easeInOut,
} from '../../shared/presets'
export type PullToRefreshStatus = 'idle' | 'pulling' | 'ready' | 'refreshing'
export interface PullToRefreshOptions {
	onRefresh: () => void | Promise<void>
	refreshing?: boolean
	disabled?: boolean
	threshold?: number
	maxPull?: number
	holdDistance?: number
	onStatusChange?: (status: PullToRefreshStatus) => void
}
const PRESS_SLOP = 4
function resistedDistance(distance: number, maxPull: number) {
	return maxPull * (1 - Math.exp(-Math.max(0, distance) / maxPull))
}
/**
 * `root` takes the gesture and carries the status attributes; `scroller` is
 * the element that scrolls (a ScrollArea viewport): a pull starts only while
 * it rests at the top, and only from inside it, so the scrollbar's thumb
 * drags as a thumb.
 */
export function attachPullToRefresh(
	root: HTMLElement,
	scroller: HTMLElement,
	initial: PullToRefreshOptions,
) {
	let options = initial,
		status: PullToRefreshStatus = 'idle',
		internal = false,
		disposed = false,
		animation: ReturnType<typeof animate> | undefined,
		target = 0,
		epoch = 0
	let gesture: { x: number; y: number; pointer: number | null } | undefined
	const y = motionValue(0),
		reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		content = root.querySelector<HTMLElement>('[data-refresh-content]')!,
		indicator = root.querySelector<HTMLElement>('[data-refresh-indicator]')!,
		buddy = root.querySelector<HTMLElement>('[data-refresh-buddy]')!,
		svg = root.querySelector<SVGSVGElement>('[data-refresh-svg]')!,
		orbit = root.querySelector<SVGGElement>('[data-refresh-orbit]')!,
		eyes = root.querySelector<SVGGElement>('[data-refresh-eyes]')!
	const labels = Array.from(
			root.querySelectorAll<HTMLElement>('[data-refresh-label]'),
		),
		labelAnimations = new Set<ReturnType<typeof animate>>(),
		buddyAnimations: ReturnType<typeof animate>[] = []
	let activeLabel = labels[0],
		ghost: HTMLElement | undefined
	const threshold = () => Math.max(24, options.threshold ?? 76),
		limit = () => Math.max(options.maxPull ?? 132, threshold() + 24),
		hold = () => Math.min(Math.max(0, options.holdDistance ?? 68), threshold()),
		refreshing = () => internal || Boolean(options.refreshing)
	const paint = () => {
		const distance = y.get(),
			progress = Math.max(0, Math.min(1, distance / threshold())),
			opacity =
				distance <= 10
					? (distance / 10) * 0.45
					: 0.45 +
						((Math.min(distance, threshold()) - 10) / (threshold() - 10)) * 0.55
		indicator.style.opacity = String(Math.max(0, opacity))
		indicator.style.transform = reduced.matches
			? 'none'
			: `scale(${0.86 + 0.14 * progress})`
		content.style.transform = reduced.matches
			? 'none'
			: `translateY(${distance}px)`
		const stretch =
			progress <= 0.55
				? 0.68 + (0.42 * progress) / 0.55
				: 1.1 - (0.18 * (progress - 0.55)) / 0.45
		buddy.style.transform = reduced.matches
			? 'none'
			: `translateY(${-7 + 7 * progress}px) rotate(${-10 + 10 * progress}deg) scaleY(${stretch})`
		root.dataset.pull = String(distance)
	}
	const settle = (to: number) => {
		animation?.stop()
		target = to
		if (reduced.matches) y.set(to)
		else animation = animate(y, to, panelSpring)
	}
	const resetLabels = () => {
		epoch++
		labelAnimations.forEach((a) => a.stop())
		labelAnimations.clear()
		ghost?.remove()
		ghost = undefined
		for (const label of labels) {
			label.style.display = label === activeLabel ? 'block' : 'none'
			label.setAttribute('aria-hidden', String(label !== activeLabel))
		}
		const reset = animate(activeLabel, { opacity: 1, y: 0 }, { duration: 0 })
		labelAnimations.add(reset)
	}
	const label = (next: PullToRefreshStatus) => {
		const incoming =
				labels[next === 'refreshing' ? 2 : next === 'ready' ? 1 : 0],
			outgoing = activeLabel
		// idle and pulling share their words: nothing to trade.
		if (incoming === outgoing) return
		resetLabels()
		const generation = ++epoch
		activeLabel = incoming
		for (const span of labels) {
			span.style.display = 'none'
			span.setAttribute('aria-hidden', 'true')
		}
		const enter = () => {
			if (disposed || generation !== epoch) return
			incoming.style.display = 'block'
			incoming.setAttribute('aria-hidden', 'false')
			const a = animate(
				incoming,
				{ opacity: [0, 1], y: reduced.matches ? 0 : [3, 0] },
				{ duration: 0.16, ease: easeOut },
			)
			labelAnimations.add(a)
		}
		if (reduced.matches) {
			enter()
			return
		}
		ghost = outgoing.cloneNode(true) as HTMLElement
		ghost.removeAttribute('data-refresh-label')
		ghost.setAttribute('aria-hidden', 'true')
		ghost.style.display = 'block'
		outgoing.parentElement!.appendChild(ghost)
		const old = ghost,
			a = animate(
				old,
				{ opacity: [1, 0], y: [0, -3] },
				{ duration: 0.16, ease: easeOut },
			)
		labelAnimations.add(a)
		void a.then(() => {
			old.remove()
			if (ghost === old) ghost = undefined
			enter()
		})
	}
	const buddyState = () => {
		buddyAnimations.forEach((a) => a.stop())
		buddyAnimations.length = 0
		const ready = status === 'ready',
			busy = status === 'refreshing',
			reduce = reduced.matches
		const loop = { duration: 0.9, ease: easeInOut, repeat: Infinity },
			calm = { duration: 1.2, ease: easeInOut, repeat: Infinity }
		buddyAnimations.push(
			animate(
				svg,
				busy
					? reduce
						? { opacity: [0.55, 1, 0.55], y: 0, rotate: 0, scale: 1 }
						: { opacity: 1, y: [0, -2, 0], rotate: [-3, 3, -3], scale: 1 }
					: {
							opacity: 1,
							y: 0,
							rotate: 0,
							scale: reduce ? 1 : ready ? 1.08 : 1,
						},
				busy
					? reduce
						? {
								...calm,
								y: { duration: 0 },
								rotate: { duration: 0 },
								scale: { duration: 0 },
							}
						: loop
					: {
							type: 'spring',
							...buttonSwapSpring,
							...(reduce ? { duration: 0 } : {}),
						},
			),
		)
		orbit.style.opacity = ready || busy ? '1' : '0'
		buddyAnimations.push(
			animate(
				orbit,
				{ rotate: reduce ? 0 : busy ? [0, 360] : ready ? 0 : -35 },
				reduce
					? { duration: 0 }
					: busy
						? loop
						: { type: 'spring', ...buttonSwapSpring },
			),
		)
		buddyAnimations.push(
			animate(
				eyes,
				{
					opacity: 1,
					scaleY: reduce ? 1 : busy ? [1, 1, 0.15, 1, 1] : ready ? 1.18 : 1,
				},
				reduce
					? { duration: 0 }
					: busy
						? loop
						: { type: 'spring', ...buttonSwapSpring },
			),
		)
		for (const mouth of root.querySelectorAll<SVGElement>(
			'[data-refresh-mouth]',
		))
			mouth.style.opacity =
				mouth.dataset.refreshMouth ===
				(busy ? 'refreshing' : ready ? 'ready' : 'idle')
					? '1'
					: '0'
	}
	const setStatus = (next: PullToRefreshStatus) => {
		if (status === next) return
		status = next
		root.dataset.status = next
		root.setAttribute('aria-busy', String(refreshing()))
		root.dataset.dragging = String(next === 'pulling' || next === 'ready')
		label(next)
		buddyState()
		options.onStatusChange?.(next)
	}
	const cancelGesture = () => {
		const id = gesture?.pointer
		gesture = undefined
		if (id !== null && id !== undefined && root.hasPointerCapture(id))
			root.releasePointerCapture(id)
	}
	const run = () => {
		if (options.disabled || refreshing()) return
		internal = true
		setStatus('refreshing')
		settle(hold())
		const complete = () => {
			if (disposed) return
			internal = false
			if (!options.refreshing) {
				setStatus('idle')
				settle(0)
			}
			root.setAttribute('aria-busy', String(refreshing()))
		}
		let result: void | Promise<void>
		try {
			result = options.onRefresh()
		} catch (error) {
			complete()
			console.error('PullToRefresh failed', error)
			return
		}
		void Promise.resolve(result).then(complete, (error) => {
			complete()
			if (!disposed) console.error('PullToRefresh failed', error)
		})
	}
	const finish = (cancel = false) => {
		const should =
			!cancel && y.get() >= threshold() && !options.disabled && !refreshing()
		cancelGesture()
		if (should) run()
		else {
			setStatus(refreshing() ? 'refreshing' : 'idle')
			settle(refreshing() ? hold() : 0)
		}
	}
	const move = (x: number, clientY: number, event: Event) => {
		if (!gesture) return
		const dx = x - gesture.x,
			dy = clientY - gesture.y
		if (scroller.scrollTop > 0 || dy < 0) {
			finish(true)
			return
		}
		if (Math.abs(dx) > dy) return
		// Under a few pixels it is still a press: a control in the feed keeps
		// its click until the pull takes the pointer over.
		if (dy < PRESS_SLOP && status === 'idle') return
		if (options.disabled || refreshing()) {
			finish(true)
			return
		}
		if (gesture.pointer !== null && !root.hasPointerCapture(gesture.pointer))
			root.setPointerCapture(gesture.pointer)
		event.preventDefault()
		animation?.stop()
		const next = resistedDistance(dy, limit())
		y.set(next)
		target = next
		setStatus(next >= threshold() ? 'ready' : 'pulling')
	}
	const canStart = () =>
		!options.disabled && !refreshing() && scroller.scrollTop <= 0 && !gesture
	const down = (e: PointerEvent) => {
		// A press released outside before it became a pull never reached `up`.
		if (gesture && gesture.pointer !== null && status === 'idle')
			cancelGesture()
		if (
			e.pointerType === 'touch' ||
			e.button !== 0 ||
			!scroller.contains(e.target as Node) ||
			!canStart()
		)
			return
		gesture = { x: e.clientX, y: e.clientY, pointer: e.pointerId }
	}
	const pointerMove = (e: PointerEvent) => {
		if (gesture?.pointer === e.pointerId) move(e.clientX, e.clientY, e)
	}
	const up = (e: PointerEvent) => {
		if (gesture?.pointer === e.pointerId) finish(e.type !== 'pointerup')
	}
	const touchStart = (e: TouchEvent) => {
		if (e.touches.length !== 1) {
			if (gesture?.pointer === null) finish(true)
			return
		}
		if (canStart() && scroller.contains(e.target as Node)) {
			const t = e.touches[0]
			gesture = { x: t.clientX, y: t.clientY, pointer: null }
		}
	}
	const touchMove = (e: TouchEvent) => {
		if (gesture?.pointer !== null) return
		if (e.touches.length !== 1) {
			finish(true)
			return
		}
		const t = e.touches[0]
		move(t.clientX, t.clientY, e)
	}
	const touchEnd = (e: TouchEvent) => {
		if (gesture?.pointer === null) finish(e.type === 'touchcancel')
	}
	const policy = () => {
		animation?.stop()
		if (reduced.matches) y.set(refreshing() ? hold() : gesture ? y.get() : 0)
		else settle(target)
		paint()
		resetLabels()
		buddyState()
	}
	const update = (next: PullToRefreshOptions) => {
		const before = refreshing()
		options = next
		root.dataset.disabled = String(Boolean(next.disabled))
		root.setAttribute('aria-busy', String(refreshing()))
		if (options.disabled && gesture) finish(true)
		if (refreshing()) {
			cancelGesture()
			setStatus('refreshing')
			settle(hold())
		} else if (before || status === 'refreshing') {
			setStatus('idle')
			settle(0)
		}
		paint()
	}
	const unsubscribe = y.on('change', paint)
	root.dataset.status = 'idle'
	root.dataset.dragging = 'false'
	resetLabels()
	paint()
	buddyState()
	update(initial)
	root.addEventListener('pointerdown', down)
	root.addEventListener('pointermove', pointerMove)
	root.addEventListener('pointerup', up)
	root.addEventListener('pointercancel', up)
	root.addEventListener('lostpointercapture', up)
	root.addEventListener('touchstart', touchStart, { passive: true })
	root.addEventListener('touchmove', touchMove, { passive: false })
	root.addEventListener('touchend', touchEnd)
	root.addEventListener('touchcancel', touchEnd)
	reduced.addEventListener('change', policy)
	return {
		update,
		dispose() {
			disposed = true
			epoch++
			cancelGesture()
			animation?.stop()
			buddyAnimations.forEach((a) => a.stop())
			labelAnimations.forEach((a) => a.stop())
			ghost?.remove()
			unsubscribe()
			y.destroy()
			root.removeEventListener('pointerdown', down)
			root.removeEventListener('pointermove', pointerMove)
			root.removeEventListener('pointerup', up)
			root.removeEventListener('pointercancel', up)
			root.removeEventListener('lostpointercapture', up)
			root.removeEventListener('touchstart', touchStart)
			root.removeEventListener('touchmove', touchMove)
			root.removeEventListener('touchend', touchEnd)
			root.removeEventListener('touchcancel', touchEnd)
			reduced.removeEventListener('change', policy)
		},
	}
}
