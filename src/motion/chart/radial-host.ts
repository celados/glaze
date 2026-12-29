import { attachSpring, motionValue } from 'motion-dom'

import {
	cartesianToAngle,
	polarToCartesian,
	radialArcFraction,
	TAU,
} from '../../charts/radial/radial-geometry'

export type RadialFrame = {
	readonly start: number
	readonly end: number
	readonly count: number
	readonly inner: number
	readonly outer: number
	readonly hitInner: number
	readonly hitOuter: number
	readonly angular: boolean
	readonly full: boolean
	readonly now: number
	readonly animate: boolean
	readonly hover: number | null
	readonly series: number | null
}

export function mountRadialHost(
	host: HTMLElement,
	initial: RadialFrame,
	onHover: (index: number | null) => void,
) {
	const ownerWindow = host.ownerDocument.defaultView
	const svg = host.querySelector<SVGSVGElement>('[data-radial-svg]')
	if (ownerWindow === null || svg === null)
		return { update: () => {}, destroy: () => {} }
	const window = ownerWindow
	const timeline = host.ownerDocument.timeline
	const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
	let frame = initial
	let pointerIndex = frame.hover
	let lastSeries: number | null = null
	let lastHover: number | null = null
	const entrance: Animation[] = []
	let pendingTarget:
		| { id: number; time: typeof timeline.currentTime }
		| undefined
	const step = () => (frame.end - frame.start) / Math.max(1, frame.count)
	const targetAngle = () =>
		frame.start +
		(frame.hover === null ? frame.now + 1 : frame.hover + 0.5) * step()
	let scrubber: Element | null = null
	const angle = motionValue(targetAngle())
	const freeSpring = attachSpring(angle, angle.get(), {
		stiffness: 420,
		damping: 42,
	})
	const readCursors = () =>
		Array.from(svg.querySelectorAll('[data-radial-cursor]'), (cursor) => {
			const radii: unknown = JSON.parse(
				cursor.getAttribute('data-radial-cursor') ?? '[]',
			)
			return { cursor, radii }
		})
	let cursors: ReturnType<typeof readCursors> = []
	const paintCursor = (next: number) => {
		for (const { cursor, radii } of cursors) {
			const radius =
				frame.hover === null || !Array.isArray(radii)
					? null
					: radii[frame.hover]
			if (typeof radius !== 'number' || !Number.isFinite(radius)) {
				cursor.setAttribute('opacity', '0')
				continue
			}
			const p = polarToCartesian(next, radius)
			cursor.setAttribute('cx', String(p.x))
			cursor.setAttribute('cy', String(p.y))
			cursor.setAttribute('opacity', '1')
		}
	}
	const freePaint = angle.on('change', (next) => {
		scrubber?.setAttribute('transform', `rotate(${(next * 180) / Math.PI})`)
		paintCursor(next)
	})

	function report(index: number | null) {
		if (pointerIndex === index) return
		pointerIndex = index
		onHover(index)
	}

	function pointer(event: PointerEvent) {
		const matrix = svg?.getScreenCTM()
		if (matrix === null || matrix === undefined || frame.count === 0) return
		const point = svg?.createSVGPoint()
		if (point === undefined) return
		point.x = event.clientX
		point.y = event.clientY
		const local = point.matrixTransform(matrix.inverse())
		if (!Number.isFinite(local.x) || !Number.isFinite(local.y))
			return report(null)
		const radius = Math.hypot(local.x, local.y)
		const angle = cartesianToAngle(local.x, local.y)
		const fraction = radialArcFraction(angle, frame.start, frame.end)
		if (fraction === null || radius < frame.hitInner || radius > frame.hitOuter)
			return report(null)
		if (frame.angular) {
			const width = (frame.outer - frame.inner) / frame.count
			const index = Math.floor((radius - frame.inner) / width)
			report(index >= 0 && index < frame.count ? index : null)
		} else {
			report(Math.min(frame.count - 1, Math.floor(frame.count * fraction)))
		}
	}

	function clear() {
		report(null)
	}

	function keyboard(event: KeyboardEvent) {
		if (frame.count === 0) return
		const position = frame.hover ?? pointerIndex ?? -1
		const end = frame.count - 1
		let next: number | null
		switch (event.key) {
			case 'Home':
				next = 0
				break
			case 'End':
				next = end
				break
			case 'ArrowRight':
			case 'ArrowDown':
				next = Math.min(end, position + 1)
				break
			case 'ArrowLeft':
			case 'ArrowUp':
				next = Math.max(0, position - 1)
				break
			case 'Escape':
				if (position < 0) return
				next = null
				break
			default:
				return
		}
		event.preventDefault()
		if (next === null && pointerIndex === null && frame.hover !== null)
			onHover(null)
		else report(next)
	}

	function paint(node: SVGElement) {
		const bin = node.getAttribute('data-radial-bin')
		const series = node.getAttribute('data-radial-series-mark')
		const opacity = Number(node.getAttribute('data-radial-opacity') ?? 1)
		const faded = Number(
			node.closest('[data-radial-layer]')?.getAttribute('data-radial-faded') ??
				0.35,
		)
		const matchesBin =
			frame.hover === null || bin === null || String(frame.hover) === bin
		const matchesSeries =
			frame.series === null ||
			series === null ||
			String(frame.series) === series
		node.setAttribute(
			'opacity',
			String(opacity * (matchesBin && matchesSeries ? 1 : faded)),
		)
	}

	function cancelTarget() {
		if (pendingTarget === undefined) return
		window.cancelAnimationFrame(pendingTarget.id)
		pendingTarget = undefined
	}

	function springTarget() {
		const target = targetAngle()
		return frame.full
			? target + Math.round((angle.get() - target) / TAU) * TAU
			: target
	}

	function syncTarget() {
		const time = timeline.currentTime
		const targetDue = pendingTarget !== undefined && pendingTarget.time !== time
		cancelTarget()
		if (preference.matches || !frame.animate) {
			angle.jump(springTarget())
			return
		}
		// A newer update can arrive on the frame a target is due, before its callback.
		// Apply the latest target on that frame so continuous input cannot postpone it.
		if (targetDue) {
			angle.set(springTarget())
			return
		}
		// Effect UI commits spring targets after its DOM update frame. Solid commits the
		// selected bin immediately; defer only the spring target to retain that ordering.
		const id = window.requestAnimationFrame(() => {
			pendingTarget = undefined
			angle.set(springTarget())
		})
		pendingTarget = { id, time }
	}

	function update(next: RadialFrame, layersChanged: boolean) {
		const previous = frame
		frame = next
		pointerIndex = frame.hover
		if (layersChanged) {
			scrubber = svg?.querySelector('[data-radial-scrubber]') ?? null
			cursors = readCursors()
		}
		if (
			layersChanged ||
			lastHover !== frame.hover ||
			lastSeries !== frame.series ||
			previous.count !== frame.count
		) {
			const wholeChart =
				layersChanged ||
				lastSeries !== frame.series ||
				lastHover === null ||
				frame.hover === null ||
				previous.count !== frame.count
			if (wholeChart)
				svg?.querySelectorAll<SVGElement>('[data-radial-mark]').forEach(paint)
			else {
				for (const index of [lastHover, frame.hover]) {
					svg
						?.querySelectorAll<SVGElement>(`[data-radial-bin="${index}"]`)
						.forEach(paint)
				}
			}
			lastHover = frame.hover
			lastSeries = frame.series
		}
		syncTarget()
		scrubber?.setAttribute(
			'transform',
			`rotate(${(angle.get() * 180) / Math.PI})`,
		)
		paintCursor(angle.get())
	}

	const onMotionPreference = () => {
		if (preference.matches) for (const animation of entrance) animation.cancel()
		syncTarget()
	}
	const first = window.requestAnimationFrame(() => {
		if (frame.animate && !preference.matches) {
			const curtain = svg.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: 420,
				easing: 'ease-out',
			})
			entrance.push(curtain)
			svg.querySelectorAll('[data-radial-enter-bin]').forEach((group) => {
				const bin = Number(group.getAttribute('data-radial-enter-bin'))
				entrance.push(
					group.animate([{ opacity: 0 }, { opacity: 1 }], {
						duration: 360,
						delay: (bin / Math.max(1, frame.count)) * 750,
						easing: 'ease-out',
						fill: 'backwards',
					}),
				)
			})
		}
	})
	preference.addEventListener('change', onMotionPreference)
	svg.addEventListener('pointermove', pointer)
	svg.addEventListener('pointerleave', clear)
	svg.addEventListener('focusout', clear)
	svg.addEventListener('keydown', keyboard)
	update(initial, true)
	return {
		update,
		destroy() {
			window.cancelAnimationFrame(first)
			cancelTarget()
			for (const animation of entrance) animation.cancel()
			preference.removeEventListener('change', onMotionPreference)
			svg.removeEventListener('pointermove', pointer)
			svg.removeEventListener('pointerleave', clear)
			svg.removeEventListener('focusout', clear)
			svg.removeEventListener('keydown', keyboard)
			freePaint()
			freeSpring()
			angle.stop()
			angle.destroy()
		},
	}
}
