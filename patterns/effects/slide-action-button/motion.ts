import { animate, springValue, type AnimationPlaybackControls } from 'motion'

import { attachButtonMotion } from '../../shared/button.motion'
import { layoutSpring, easeOut } from '../../shared/presets'
const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value))
export type SlideActionEvents = {
	pointerdown: (event: PointerEvent) => void
	pointermove: (event: PointerEvent) => void
	pointerup: (event: PointerEvent) => void
	pointercancel: (event: PointerEvent) => void
	keydown: (event: KeyboardEvent) => void
}
export function attachSlideActionButton(
	root: HTMLDivElement,
	notify: (complete: boolean) => void,
	onComplete: () => void,
	options: {
		externalEvents?: boolean
		onController?: (events: SlideActionEvents) => void
	} = {},
) {
	const thumb = root.querySelector<HTMLButtonElement>('[data-slide-thumb]')!,
		fill = root.querySelector<HTMLElement>('[data-slide-fill]')!,
		label = root.querySelector<HTMLElement>('[data-slide-label]')!,
		completeLabel = root.querySelector<HTMLElement>('[data-slide-complete]')!,
		path = root.querySelector('path')!,
		reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		x = springValue<number>(0, layoutSpring)
	let max = 0,
		completed = false,
		resetTimer: number | undefined,
		pointer:
			| { id: number; start: number; offset: number; dragging: boolean }
			| undefined,
		completeAnimation: AnimationPlaybackControls | undefined
	const render = (value: number) => {
		const progress = clamp(value / Math.max(max, 1), 0, 1)
		thumb.style.translate = `${value}px 0px`
		fill.style.transform = `scaleX(${progress})`
		label.style.opacity = String(
			progress <= 0.35
				? 1 - (progress / 0.35) * 0.25
				: clamp(0.75 - ((progress - 0.35) / 0.3) * 0.75, 0, 0.75),
		)
		const points =
				progress < 0.5
					? [
							[8, 5, 15, 12, 8, 19],
							[7, 8, 12, 14, 17, 10],
						]
					: [
							[7, 8, 12, 14, 17, 10],
							[5, 12, 10, 17, 19, 7],
						],
			t = progress < 0.5 ? progress * 2 : (progress - 0.5) * 2,
			p = points[0]!.map(
				(value, index) => value + (points[1]![index]! - value) * t,
			)
		path.setAttribute(
			'd',
			`M ${p[0]} ${p[1]} L ${p[2]} ${p[3]} L ${p[4]} ${p[5]}`,
		)
	}
	const stopChange = x.on('change', render),
		moveTo = (target: number) => {
			if (reduced.matches) x.jump(target)
			else x.set(target)
		},
		setCompleted = (next: boolean) => {
			completed = next
			notify(next)
			completeAnimation?.stop()
			completeAnimation = animate(
				completeLabel,
				{ opacity: next ? 1 : 0 },
				{ duration: reduced.matches ? 0 : 0.15, ease: easeOut },
			)
		},
		reset = () => {
			setCompleted(false)
			moveTo(0)
		},
		complete = () => {
			if (completed || max === 0) return
			setCompleted(true)
			moveTo(max)
			onComplete()
			clearTimeout(resetTimer)
			resetTimer = window.setTimeout(
				reset,
				Number(root.dataset.slideReset ?? 1200),
			)
		},
		measure = () => {
			max = Math.max(root.clientWidth - thumb.clientWidth - 8, 0)
			render(x.get())
		},
		release = () => {
			if (!pointer) return
			try {
				if (thumb.hasPointerCapture(pointer.id))
					thumb.releasePointerCapture(pointer.id)
			} catch {}
			pointer = undefined
		}
	const isThumbTarget = (event: Event) =>
		event.target instanceof Node && thumb.contains(event.target)
	const down = (event: PointerEvent) => {
			if (!isThumbTarget(event)) return
			if (
				event.defaultPrevented ||
				thumb.disabled ||
				completed ||
				pointer ||
				event.button !== 0
			)
				return
			pointer = {
				id: event.pointerId,
				start: event.clientX,
				offset: x.get(),
				dragging: false,
			}
			x.jump(x.get())
			try {
				thumb.setPointerCapture(event.pointerId)
			} catch {}
		},
		move = (event: PointerEvent) => {
			if (!pointer || pointer.id !== event.pointerId) return
			if (event.defaultPrevented) {
				cancel(event)
				return
			}
			const delta = event.clientX - pointer.start
			if (!pointer.dragging && Math.abs(delta) < 3) return
			pointer.dragging = true
			x.jump(clamp(pointer.offset + delta, 0, max))
		},
		up = (event: PointerEvent) => {
			if (!pointer || pointer.id !== event.pointerId) return
			const dragged = pointer.dragging && !event.defaultPrevented
			release()
			if (!dragged) {
				if (event.defaultPrevented) moveTo(0)
				return
			}
			if (x.get() >= max * Number(root.dataset.slideThreshold ?? 0.82))
				complete()
			else moveTo(0)
		},
		cancel = (event: PointerEvent) => {
			if (pointer && event.pointerId !== pointer.id) return
			release()
			if (!completed) moveTo(0)
		},
		key = (event: KeyboardEvent) => {
			if (!isThumbTarget(event)) return
			if (
				event.defaultPrevented ||
				thumb.disabled ||
				(event.key !== 'Enter' && event.key !== ' ')
			)
				return
			event.preventDefault()
			complete()
		},
		policy = () => {
			if (reduced.matches) x.jump(completed ? max : pointer ? x.get() : 0)
			completeAnimation?.stop()
			completeLabel.style.opacity = completed ? '1' : '0'
		}
	options.onController?.({
		pointerdown: down,
		pointermove: move,
		pointerup: up,
		pointercancel: cancel,
		keydown: key,
	})
	if (!options.externalEvents) {
		thumb.addEventListener('pointerdown', down)
		window.addEventListener('pointermove', move)
		window.addEventListener('pointerup', up)
		window.addEventListener('pointercancel', cancel)
		thumb.addEventListener('keydown', key)
	}
	reduced.addEventListener('change', policy)
	const resize = new ResizeObserver(measure)
	resize.observe(root)
	resize.observe(thumb)
	const press = attachButtonMotion(thumb, {
		pressScale: () => (completed ? 1 : 0.94),
		hoverScale: () => 1,
		ripple: () => false,
	})
	measure()
	render(0)
	return () => {
		release()
		clearTimeout(resetTimer)
		thumb.removeEventListener('pointerdown', down)
		window.removeEventListener('pointermove', move)
		window.removeEventListener('pointerup', up)
		window.removeEventListener('pointercancel', cancel)
		thumb.removeEventListener('keydown', key)
		reduced.removeEventListener('change', policy)
		resize.disconnect()
		completeAnimation?.stop()
		stopChange()
		x.destroy()
		press()
	}
}
