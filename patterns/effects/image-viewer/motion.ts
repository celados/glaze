// Image viewer motion (beUI morphing-lightbox, https://beui.dev/components/motion/image-viewer).
// One DOM attachment owns everything the pointer and the clock do inside the
// lightbox panel, so the binding renders plain markup and this module owns
// the behavior: the shared-element (FLIP) transition between the
// thumbnail and the stage image, zoom, pan, pinch, swipe, double-tap, wheel,
// the arrow/+/-/0 keys and the slide between gallery images. UI SDK's Dialog owns
// the modal semantics (role, focus trap, Escape, scroll lock, return focus).
//
// Markup contract (the bindings render it, `data-viewer-*` are the hooks):
//   [data-viewer-viewport]                  the area the image may fill
//     [data-viewer-stage]                   shared element: data-index, data-width, data-height
//       [data-viewer-image]                 <img>; zoom, pan and swipe move it
//   [data-viewer-chrome]                    header and footer, faded with the panel
//   [data-viewer-action="zoom-in|zoom-out"] buttons the attachment wires
// The thumbnail of the shown image (`origin()`) is the FLIP source; while the
// viewer owns the image the attachment marks it `data-viewer-origin`.

import {
	prefersReducedMotion,
	resolveExit,
	resolveSpring,
} from '@celados/glaze/springs'
import { animate, motionValue } from 'motion'

export type ImageViewerOptions = {
	/** The thumbnail <img> of the image being shown, or null when it has none. */
	origin: () => HTMLElement | null
	/** Move to the previous (-1) or next (1) image; the binding clamps. */
	navigate: (direction: -1 | 1) => void
	/** Dismiss the viewer (a tap on the empty area around the image). */
	close: () => void
	/** Image sources in gallery order; neighbors are preloaded. */
	sources: () => string[]
}

const MAX_ZOOM = 4
const DOUBLE_ZOOM = 2
const SWIPE_DISTANCE = 64
const SWIPE_VELOCITY = 0.4
const TAP_SLOP = 8
const KEY_PAN = 48

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value))

export function attachImageViewer(
	content: HTMLElement,
	options: ImageViewerOptions,
) {
	const viewport = content.querySelector<HTMLElement>('[data-viewer-viewport]')
	const stage = content.querySelector<HTMLElement>('[data-viewer-stage]')
	const image = content.querySelector<HTMLElement>('[data-viewer-image]')
	if (!viewport || !stage || !image) return () => {}

	const chrome = [
		...content.querySelectorAll<HTMLElement>('[data-viewer-chrome]'),
	]
	const buttons = {
		in: content.querySelector<HTMLElement>('[data-viewer-action="zoom-in"]'),
		out: content.querySelector<HTMLElement>('[data-viewer-action="zoom-out"]'),
	}
	const ratio = () => {
		const width = Number(stage.dataset.width)
		const height = Number(stage.dataset.height)
		return width > 0 && height > 0 ? width / height : 1
	}

	// Pose of the image inside the stage: pan and zoom (swipe is a pan at 1x).
	const panX = motionValue(0)
	const panY = motionValue(0)
	const zoom = motionValue(1)
	// 0 = the thumbnail's pose, 1 = resting in the stage.
	const flip = motionValue(1)
	type Controls = ReturnType<typeof animate>
	const running = new Set<Controls>()
	const run = (controls: Controls) => {
		running.add(controls)
		void controls.then(() => running.delete(controls))
		return controls
	}
	const stopAll = () => {
		for (const controls of running) controls.stop()
		running.clear()
	}
	// Pan and zoom springs are interruptible by the next gesture.
	let poseRuns: Controls[] = []
	const runPose = (controls: Controls) => {
		poseRuns.push(controls)
		return run(controls)
	}
	const stopPose = () => {
		for (const controls of poseRuns) controls.stop()
		poseRuns = []
	}

	let from: {
		dx: number
		dy: number
		s: number
		ix: number
		iy: number
		r: number
	} | null = null
	let marked: HTMLElement | null = null
	let alive = true
	let closing = false
	let index = Number(stage.dataset.index)

	const mark = (next: HTMLElement | null) => {
		if (marked === next) return
		marked?.removeAttribute('data-viewer-origin')
		marked = next
		marked?.setAttribute('data-viewer-origin', '')
	}

	const renderImage = () => {
		const s = zoom.get()
		const x = panX.get()
		const y = panY.get()
		image.style.transform =
			x === 0 && y === 0 && s === 1
				? 'none'
				: `translate3d(${x}px, ${y}px, 0) scale(${s})`
		content.toggleAttribute('data-zoomed', s > 1.001)
		image.style.cursor = s > 1.001 ? 'grab' : ''
		for (const [button, off] of [
			[buttons.in, s >= MAX_ZOOM - 0.001],
			[buttons.out, s <= 1.001],
		] as const) {
			if (button) button.setAttribute('aria-disabled', String(off))
		}
	}
	const renderStage = () => {
		const p = flip.get()
		if (!from || p >= 1) {
			stage.style.transform = ''
			stage.style.clipPath = ''
			return
		}
		const q = 1 - p
		stage.style.transform = `translate3d(${from.dx * q}px, ${from.dy * q}px, 0) scale(${1 + (from.s - 1) * q})`
		stage.style.clipPath = `inset(${Math.max(0, from.iy * q)}px ${Math.max(0, from.ix * q)}px round ${Math.max(0, from.r * q)}px)`
	}
	const stops = [
		panX.on('change', renderImage),
		panY.on('change', renderImage),
		zoom.on('change', renderImage),
		flip.on('change', renderStage),
	]

	// The stage is the image's own aspect box, fitted into the viewport, so the
	// thumbnail morph and the pan limits both work on the picture itself.
	const layout = () => {
		const vw = viewport.clientWidth
		const vh = viewport.clientHeight
		const r = ratio()
		const width = Math.min(vw, vh * r)
		stage.style.width = `${width}px`
		stage.style.height = `${width / r}px`
		clampPan()
	}
	const limits = () => {
		const s = zoom.get()
		return {
			x: Math.max(0, (stage.offsetWidth * s - viewport.clientWidth) / 2),
			y: Math.max(0, (stage.offsetHeight * s - viewport.clientHeight) / 2),
		}
	}
	const clampPan = () => {
		const max = limits()
		panX.jump(clamp(panX.get(), -max.x, max.x))
		panY.jump(clamp(panY.get(), -max.y, max.y))
	}

	// The thumbnail's crop radius: its own, or the frame's that clips it.
	const radius = (origin: HTMLElement) => {
		for (const element of [origin, origin.parentElement]) {
			const value = element
				? Number.parseFloat(getComputedStyle(element).borderTopLeftRadius)
				: 0
			if (value > 0) return value
		}
		return 0
	}
	const toThumbnail = (origin: HTMLElement) => {
		const box = origin.getBoundingClientRect()
		const area = viewport.getBoundingClientRect()
		const w = stage.offsetWidth
		const h = stage.offsetHeight
		if (!box.width || !box.height || !w || !h) return null
		// The thumbnail covers its box with the same picture: scale the stage
		// until it covers it too, then clip what the thumbnail crops.
		const s = Math.max(box.width / w, box.height / h)
		return {
			dx: box.left + box.width / 2 - (area.left + area.width / 2),
			dy: box.top + box.height / 2 - (area.top + area.height / 2),
			s,
			ix: (w * s - box.width) / 2 / s,
			iy: (h * s - box.height) / 2 / s,
			r: radius(origin) / s,
		}
	}
	const visible = (origin: HTMLElement) => {
		const box = origin.getBoundingClientRect()
		return (
			box.bottom > 0 &&
			box.right > 0 &&
			box.top < innerHeight &&
			box.left < innerWidth
		)
	}

	const fadeChrome = (to: number, transition: object) => {
		for (const element of chrome)
			run(animate(element, { opacity: to }, transition))
	}

	const enter = () => {
		layout()
		const origin = options.origin()
		mark(origin)
		const spring = resolveSpring(stage, 'slow')
		const target =
			origin && !prefersReducedMotion() ? toThumbnail(origin) : null
		for (const element of chrome) element.style.opacity = '0'
		if (!target) {
			stage.style.opacity = '0'
			run(animate(stage, { opacity: 1 }, { duration: 0.16 }))
			fadeChrome(1, { duration: 0.16 })
			return
		}
		from = target
		flip.jump(0)
		void run(animate(flip, 1, spring)).then(() => {
			if (alive && !closing) flip.jump(1)
		})
		fadeChrome(1, resolveSpring(stage, 'moderate'))
	}

	const exit = () => {
		closing = true
		stopAll()
		const origin = options.origin()
		const exitTween = resolveExit(stage, 'slow')
		const done = () => {
			if (alive && closing) mark(null)
		}
		fadeChrome(0, resolveExit(stage, 'moderate'))
		if (zoom.get() !== 1 || panX.get() !== 0 || panY.get() !== 0) {
			if (prefersReducedMotion()) {
				zoom.jump(1)
				panX.jump(0)
				panY.jump(0)
			} else {
				for (const value of [panX, panY]) run(animate(value, 0, exitTween))
				run(animate(zoom, 1, exitTween))
			}
		}
		const target =
			origin && visible(origin) && !prefersReducedMotion()
				? toThumbnail(origin)
				: null
		if (!target) {
			void run(animate(stage, { opacity: 0 }, exitTween)).then(done)
			return
		}
		from = target
		void run(animate(flip, 0, exitTween)).then(done)
	}

	// Zoom keeping the image point under `at` (viewport-relative, from the
	// stage center) fixed; clamps pan to the picture's edges.
	let zoomTarget = 1
	const zoomAt = (
		next: number,
		at: { x: number; y: number },
		immediate: boolean,
	) => {
		const s = zoom.get()
		const target = clamp(next, 1, MAX_ZOOM)
		zoomTarget = target
		const k = target / s
		const max = {
			x: Math.max(0, (stage.offsetWidth * target - viewport.clientWidth) / 2),
			y: Math.max(0, (stage.offsetHeight * target - viewport.clientHeight) / 2),
		}
		const x =
			target === 1 ? 0 : clamp(at.x - (at.x - panX.get()) * k, -max.x, max.x)
		const y =
			target === 1 ? 0 : clamp(at.y - (at.y - panY.get()) * k, -max.y, max.y)
		stopPose()
		if (immediate || prefersReducedMotion()) {
			zoom.jump(target)
			panX.jump(x)
			panY.jump(y)
			return
		}
		const spring = resolveSpring(stage, 'moderate')
		runPose(animate(zoom, target, spring))
		runPose(animate(panX, x, spring))
		runPose(animate(panY, y, spring))
	}
	const relative = (clientX: number, clientY: number) => {
		const box = viewport.getBoundingClientRect()
		return {
			x: clientX - (box.left + box.width / 2),
			y: clientY - (box.top + box.height / 2),
		}
	}
	const step = (direction: 1 | -1) => {
		// From where the last zoom is headed, so quick presses keep stepping.
		const s = zoomTarget
		const next =
			direction === 1
				? s < DOUBLE_ZOOM - 0.001
					? DOUBLE_ZOOM
					: MAX_ZOOM
				: s > DOUBLE_ZOOM + 0.001
					? DOUBLE_ZOOM
					: 1
		zoomAt(next, { x: 0, y: 0 }, false)
	}

	// Pointers: one pans (zoomed) or swipes (1x); two pinch.
	const pointers = new Map<number, { x: number; y: number }>()
	let drag: {
		x: number
		y: number
		time: number
		moved: boolean
		// Captured pointers report the viewport as their target on release, so
		// whether the press began on the picture is kept from the press itself.
		onImage: boolean
	} | null = null
	let pinch: { distance: number; zoom: number } | null = null
	let lastTap: { x: number; y: number; time: number } | null = null
	const distance = () => {
		const [a, b] = [...pointers.values()]
		return Math.hypot(a!.x - b!.x, a!.y - b!.y)
	}
	const onPointerDown = (event: PointerEvent) => {
		if (closing || (event.pointerType === 'mouse' && event.button !== 0)) return
		if ((event.target as Element).closest('button, a, input')) return
		viewport.setPointerCapture(event.pointerId)
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
		stopPose()
		if (pointers.size === 2) {
			pinch = { distance: distance(), zoom: zoom.get() }
			drag = null
		} else {
			drag = {
				x: event.clientX,
				y: event.clientY,
				time: event.timeStamp,
				moved: false,
				onImage: !!(event.target as Element).closest('[data-viewer-image]'),
			}
		}
	}
	const onPointerMove = (event: PointerEvent) => {
		const point = pointers.get(event.pointerId)
		if (!point) return
		const dx = event.clientX - point.x
		const dy = event.clientY - point.y
		point.x = event.clientX
		point.y = event.clientY
		if (pinch && pointers.size === 2) {
			const [a, b] = [...pointers.values()]
			const mid = relative((a!.x + b!.x) / 2, (a!.y + b!.y) / 2)
			zoomAt(pinch.zoom * (distance() / pinch.distance), mid, true)
			return
		}
		if (!drag) return
		if (
			!drag.moved &&
			Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < TAP_SLOP
		)
			return
		drag.moved = true
		const max = limits()
		if (zoom.get() > 1.001) {
			panX.jump(clamp(panX.get() + dx, -max.x, max.x))
			panY.jump(clamp(panY.get() + dy, -max.y, max.y))
		} else {
			// A swipe follows the finger; the edge of the gallery resists.
			panX.jump(panX.get() + dx)
		}
	}
	const onPointerUp = (event: PointerEvent) => {
		const had = pointers.delete(event.pointerId)
		if (!had) return
		if (pinch) {
			if (pointers.size < 2) pinch = null
			if (zoom.get() < 1.05) zoomAt(1, { x: 0, y: 0 }, false)
			drag = null
			return
		}
		const gesture = drag
		drag = null
		if (!gesture) return
		if (!gesture.moved) {
			tap(event, gesture.onImage)
			return
		}
		if (zoom.get() > 1.001) return
		const travel = panX.get()
		const speed = Math.abs(travel) / Math.max(1, event.timeStamp - gesture.time)
		const swiped =
			Math.abs(travel) > SWIPE_DISTANCE ||
			(Math.abs(travel) > 24 && speed > SWIPE_VELOCITY)
		if (swiped) options.navigate(travel < 0 ? 1 : -1)
		// A swipe that navigates re-enters through the slide; one that does not
		// (or has nowhere to go) springs back.
		if (!swiped || Number(stage.dataset.index) === index)
			runPose(animate(panX, 0, resolveSpring(stage, 'moderate')))
	}
	const tap = (event: PointerEvent, onImage: boolean) => {
		const previous = lastTap
		lastTap = { x: event.clientX, y: event.clientY, time: event.timeStamp }
		if (
			previous &&
			event.timeStamp - previous.time < 320 &&
			Math.hypot(previous.x - event.clientX, previous.y - event.clientY) < 32
		) {
			lastTap = null
			const s = zoom.get()
			zoomAt(
				s > 1.001 ? 1 : DOUBLE_ZOOM,
				relative(event.clientX, event.clientY),
				false,
			)
			return
		}
		// The empty area around the picture dismisses (the Dialog only knows
		// about presses outside the whole panel).
		if (zoom.get() <= 1.001 && !onImage) options.close()
	}
	const onPointerCancel = (event: PointerEvent) => {
		pointers.delete(event.pointerId)
		pinch = null
		drag = null
		if (zoom.get() <= 1.001)
			runPose(animate(panX, 0, resolveSpring(stage, 'moderate')))
	}
	const onWheel = (event: WheelEvent) => {
		event.preventDefault()
		const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002))
		zoomAt(zoom.get() * factor, relative(event.clientX, event.clientY), true)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		if (
			event.defaultPrevented ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey
		)
			return
		const zoomed = zoom.get() > 1.001
		const pan = (x: number, y: number) => {
			event.preventDefault()
			const max = limits()
			panX.jump(clamp(panX.get() + x, -max.x, max.x))
			panY.jump(clamp(panY.get() + y, -max.y, max.y))
		}
		switch (event.key) {
			case 'ArrowLeft':
			case 'ArrowRight': {
				const direction = event.key === 'ArrowLeft' ? -1 : 1
				event.preventDefault()
				if (zoomed) pan(-direction * -KEY_PAN, 0)
				else options.navigate(direction)
				break
			}
			case 'ArrowUp':
			case 'ArrowDown':
				if (zoomed) pan(0, event.key === 'ArrowUp' ? KEY_PAN : -KEY_PAN)
				break
			case '+':
			case '=':
				event.preventDefault()
				step(1)
				break
			case '-':
			case '_':
				event.preventDefault()
				step(-1)
				break
			case '0':
				event.preventDefault()
				zoomAt(1, { x: 0, y: 0 }, false)
				break
		}
	}
	const onDragStart = (event: Event) => event.preventDefault()
	const onClick = (event: MouseEvent) => {
		// The padding around the picture is part of the panel, which the Dialog
		// does not count as outside.
		if (event.target === content) options.close()
		const action = (event.target as Element).closest<HTMLElement>(
			'[data-viewer-action]',
		)?.dataset.viewerAction
		if (action === 'zoom-in') step(1)
		if (action === 'zoom-out') step(-1)
	}

	// The picture changed (arrow, button or swipe): reset the pose, size the
	// stage for its aspect ratio, and slide the new one in from its side.
	const change = () => {
		const next = Number(stage.dataset.index)
		if (!closing && next !== index) {
			const direction = next > index ? 1 : -1
			index = next
			stopPose()
			stopAll()
			// A change mid-entrance lands the entrance first: the flight, the
			// stage fade and the chrome all at rest.
			flip.jump(1)
			stage.style.opacity = ''
			for (const element of chrome) element.style.opacity = '1'
			zoom.jump(1)
			zoomTarget = 1
			panY.jump(0)
			layout()
			mark(options.origin())
			const sources = options.sources()
			for (const neighbor of [next - 1, next + 1]) {
				const source = sources[neighbor]
				if (source) new Image().src = source
			}
			if (prefersReducedMotion()) {
				panX.jump(0)
				image.style.opacity = '0'
				run(animate(image, { opacity: 1 }, { duration: 0.12 }))
				return
			}
			panX.jump(direction * 56)
			image.style.opacity = '0'
			run(animate(image, { opacity: 1 }, { duration: 0.16 }))
			runPose(animate(panX, 0, resolveSpring(stage, 'moderate')))
		} else layout()
	}
	const attributes = new MutationObserver(change)
	attributes.observe(stage, {
		attributes: true,
		attributeFilter: ['data-index', 'data-width', 'data-height'],
	})
	const states = new MutationObserver(() => {
		if (content.hasAttribute('data-closed')) {
			if (!closing) exit()
		} else if (closing) {
			// Reopened before the exit finished: UI SDK keeps this content, so
			// the exit is dropped and the entrance plays again.
			closing = false
			stopAll()
			enter()
		}
	})
	states.observe(content, {
		attributes: true,
		attributeFilter: ['data-closed', 'data-open'],
	})
	const resize = new ResizeObserver(layout)
	resize.observe(viewport)

	viewport.addEventListener('pointerdown', onPointerDown)
	viewport.addEventListener('pointermove', onPointerMove)
	viewport.addEventListener('pointerup', onPointerUp)
	viewport.addEventListener('pointercancel', onPointerCancel)
	viewport.addEventListener('wheel', onWheel, { passive: false })
	content.addEventListener('keydown', onKeyDown)
	content.addEventListener('click', onClick)
	content.addEventListener('dragstart', onDragStart)

	renderImage()
	// First frame: size the stage, then play the shared-element enter.
	layout()
	for (const element of chrome) element.style.opacity = '0'
	stage.style.visibility = 'hidden'
	const frame = requestAnimationFrame(() => {
		stage.style.visibility = ''
		if (content.hasAttribute('data-closed')) return
		enter()
	})

	return () => {
		alive = false
		cancelAnimationFrame(frame)
		stopAll()
		stopPose()
		stops.forEach((stop) => stop())
		attributes.disconnect()
		states.disconnect()
		resize.disconnect()
		viewport.removeEventListener('pointerdown', onPointerDown)
		viewport.removeEventListener('pointermove', onPointerMove)
		viewport.removeEventListener('pointerup', onPointerUp)
		viewport.removeEventListener('pointercancel', onPointerCancel)
		viewport.removeEventListener('wheel', onWheel)
		content.removeEventListener('keydown', onKeyDown)
		content.removeEventListener('click', onClick)
		content.removeEventListener('dragstart', onDragStart)
		marked?.removeAttribute('data-viewer-origin')
		marked = null
	}
}
