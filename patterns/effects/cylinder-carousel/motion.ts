import { animate, motionValue } from 'motion'

import {
	cylinderBall,
	cylinderGeometry,
	type CylinderGeometryOptions,
} from './utils'
export interface CylinderCarouselOptions extends CylinderGeometryOptions {
	dragSpeed?: number
	snap?: boolean
	autoRotate?: boolean
	autoRotateSpeed?: number
	defaultIndex?: number
	onIndexChange?: (index: number) => void
	height?: number
}
// beUI cylinder-carousel.tsx: release velocity feeds this deliberately loose spring.
const GLIDE = {
	type: 'spring' as const,
	stiffness: 40,
	damping: 20,
	mass: 3,
	restDelta: 0.001,
	restSpeed: 0.005,
}
export function attachCylinderCarousel(
	stage: HTMLElement,
	initial: CylinderCarouselOptions,
) {
	let options = initial,
		geometry = cylinderGeometry(stage.clientWidth, options)
	const scroll = motionValue(options.defaultIndex ?? 0),
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: ReturnType<typeof animate> | undefined,
		frame = 0,
		wheelTimer: ReturnType<typeof setTimeout> | undefined,
		hovered = false,
		interacted = false,
		disposed = false
	let pointer: number | undefined,
		drag = {
			startX: 0,
			startScroll: 0,
			lastX: 0,
			lastT: 0,
			prevX: 0,
			prevT: 0,
		},
		target = scroll.get(),
		lastIndex = options.defaultIndex ?? 0
	const balls = () =>
		Array.from(
			stage.querySelectorAll<HTMLElement>(':scope > [data-cylinder-ball]'),
		)
	const paint = () => {
		const items = balls()
		items.forEach((item, index) => {
			const b = cylinderBall(index, scroll.get(), items.length, geometry)
			Object.assign(item.style, {
				width: `${geometry.size}px`,
				height: `${geometry.size}px`,
				marginLeft: `${-geometry.size / 2}px`,
				marginTop: `${-geometry.size / 2}px`,
				transform: `translate(${b.x}px,${b.y}px) scale(${b.scale})`,
				visibility: b.visibility,
			})
		})
		stage.style.height = `${options.height ?? geometry.size}px`
		stage.dataset.scroll = String(scroll.get())
		if (items.length) {
			const index =
				((Math.round(scroll.get()) % items.length) + items.length) %
				items.length
			stage.dataset.index = String(index)
			if (index !== lastIndex) {
				lastIndex = index
				options.onIndexChange?.(index)
			}
		}
	}
	const stop = () => {
		animation?.stop()
		animation = undefined
		clearTimeout(wheelTimer)
		wheelTimer = undefined
	}
	const glide = (to: number, velocity = 0) => {
		stop()
		target = to
		if (reduced.matches) {
			scroll.set(to)
			return
		}
		const running = animate(scroll, to, { ...GLIDE, velocity })
		animation = running
		void running.then(() => {
			if (animation === running) animation = undefined
		})
	}
	const settle = (velocity: number) => {
		const projected = scroll.get() + Math.max(-6, Math.min(6, velocity * 0.45))
		glide(options.snap === false ? projected : Math.round(projected), velocity)
	}
	const down = (event: PointerEvent) => {
		if (event.button !== 0 || pointer !== undefined || balls().length === 0)
			return
		event.preventDefault()
		stop()
		interacted = true
		pointer = event.pointerId
		stage.setPointerCapture(pointer)
		const now = performance.now()
		drag = {
			startX: event.clientX,
			startScroll: scroll.get(),
			lastX: event.clientX,
			lastT: now,
			prevX: event.clientX,
			prevT: now,
		}
	}
	const move = (event: PointerEvent) => {
		if (event.pointerId !== pointer) return
		scroll.set(
			drag.startScroll -
				((event.clientX - drag.startX) * (options.dragSpeed ?? 1.5)) /
					geometry.gap,
		)
		drag.prevX = drag.lastX
		drag.prevT = drag.lastT
		drag.lastX = event.clientX
		drag.lastT = performance.now()
	}
	const finish = (event: PointerEvent) => {
		if (event.pointerId !== pointer) return
		pointer = undefined
		if (stage.hasPointerCapture(event.pointerId))
			stage.releasePointerCapture(event.pointerId)
		const dt = drag.lastT - drag.prevT,
			velocity =
				event.type === 'pointerup' && dt > 0
					? ((-(drag.lastX - drag.prevX) / dt) *
							(options.dragSpeed ?? 1.5) *
							1000) /
						geometry.gap
					: 0
		settle(velocity)
	}
	const key = (event: KeyboardEvent) => {
		if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
		event.preventDefault()
		interacted = true
		glide(
			Math.round(scroll.get()) + (event.key === 'ArrowRight' ? 1 : -1),
			scroll.getVelocity(),
		)
	}
	const wheel = (event: WheelEvent) => {
		if (!balls().length) return
		event.preventDefault()
		interacted = true
		stop()
		const delta =
			Math.abs(event.deltaX) > Math.abs(event.deltaY)
				? event.deltaX
				: event.deltaY
		scroll.set(scroll.get() + delta / geometry.gap)
		wheelTimer = setTimeout(() => settle(scroll.getVelocity()), 140)
	}
	const enter = () => {
			hovered = true
		},
		leave = () => {
			hovered = false
		}
	const policy = () => {
		if (reduced.matches) {
			const destination =
				pointer !== undefined ||
				wheelTimer !== undefined ||
				(options.autoRotate && !interacted)
					? scroll.get()
					: target
			stop()
			scroll.set(options.snap === false ? destination : Math.round(destination))
		}
		syncAutoplay()
	}
	const syncAutoplay = () => {
		cancelAnimationFrame(frame)
		frame = 0
		if (!options.autoRotate || reduced.matches || interacted || !balls().length)
			return
		let last = performance.now()
		const tick = (now: number) => {
			if (disposed || interacted) {
				frame = 0
				return
			}
			const delta = (now - last) / 1000
			last = now
			if (pointer === undefined && !hovered && !animation)
				scroll.set(scroll.get() + (options.autoRotateSpeed ?? 0.4) * delta)
			frame = requestAnimationFrame(tick)
		}
		frame = requestAnimationFrame(tick)
	}
	const measure = () => {
		geometry = cylinderGeometry(stage.clientWidth, options)
		paint()
	}
	const resize = new ResizeObserver(measure),
		mutation = new MutationObserver(() => {
			measure()
			syncAutoplay()
		}),
		unsubscribe = scroll.on('change', paint)
	resize.observe(stage)
	mutation.observe(stage, { childList: true })
	stage.addEventListener('pointerdown', down)
	stage.addEventListener('pointermove', move)
	stage.addEventListener('pointerup', finish)
	stage.addEventListener('pointercancel', finish)
	stage.addEventListener('lostpointercapture', finish)
	stage.addEventListener('keydown', key)
	stage.addEventListener('wheel', wheel, { passive: false })
	stage.addEventListener('pointerenter', enter)
	stage.addEventListener('pointerleave', leave)
	reduced.addEventListener('change', policy)
	measure()
	syncAutoplay()
	return {
		update(next: CylinderCarouselOptions) {
			options = next
			measure()
			syncAutoplay()
		},
		dispose() {
			disposed = true
			stop()
			cancelAnimationFrame(frame)
			const id = pointer
			pointer = undefined
			if (id !== undefined && stage.hasPointerCapture(id))
				stage.releasePointerCapture(id)
			resize.disconnect()
			mutation.disconnect()
			unsubscribe()
			scroll.destroy()
			stage.removeEventListener('pointerdown', down)
			stage.removeEventListener('pointermove', move)
			stage.removeEventListener('pointerup', finish)
			stage.removeEventListener('pointercancel', finish)
			stage.removeEventListener('lostpointercapture', finish)
			stage.removeEventListener('keydown', key)
			stage.removeEventListener('wheel', wheel)
			stage.removeEventListener('pointerenter', enter)
			stage.removeEventListener('pointerleave', leave)
			reduced.removeEventListener('change', policy)
		},
	}
}
