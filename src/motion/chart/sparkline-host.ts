/* @license Effect UI sparkline host, MIT (Poggen/fluid-effect-ui at faa9e205). */
// Framework-neutral DOM host for Sparkline: ResizeObserver width measurement,
// pointer & keyboard navigation, WAAPI clipPath entrance, cubic ease-in-out
// data transition, and motion-dom springs for guide X and indicator dot Y.
import { attachSpring, motionValue } from 'motion'

import type { SparklineConfigProps } from '../../charts/sparkline/types'

import {
	interpolateSparklineLayout,
	sparklineIndexAtX,
} from '../../charts/sparkline/geometry'
import {
	sparklineFillPath,
	sparklineKind,
	sparklineLayout,
	sparklinePadding,
	sparklineStrokePath,
} from '../../charts/sparkline/layout'
import { observeSparklineWidth } from '../../charts/sparkline/observer'

export interface SparklineFrame {
	readonly configuration: SparklineConfigProps
	readonly width: number
	readonly hover: number | null
}

export interface SparklineHostController {
	update: (next: SparklineFrame) => void
	destroy: () => void
}

export function mountSparklineHost(
	node: HTMLElement,
	initial: SparklineFrame,
	onWidth: (width: number) => void,
	onHover: (index: number | null) => void,
): SparklineHostController {
	const browserWindow = node.ownerDocument.defaultView
	if (browserWindow === null) return { update: () => {}, destroy: () => {} }
	const view = browserWindow
	const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)')
	let frame = initial
	let width = 0
	let initialMeasurePending = false
	let observed: number | null = null
	let prior = sparklineLayout(initial.configuration, initial.width)
	let mountedAnimation: Animation | undefined
	let frameId = 0
	let x = 0
	let y = 0
	let releaseSpring: (() => void) | undefined
	let mountedSpring: { stiffness: number; damping: number } | undefined
	let guide = node.querySelector('[data-sparkline-guide]')
	let dot = node.querySelector('[data-sparkline-dot]')
	const motionX = motionValue(0)
	const motionY = motionValue(0)

	const moveX = motionX.on('change', (value) => {
		guide?.setAttribute('transform', `translate(${value} 0)`)
	})
	const moveY = motionY.on('change', (value) => {
		dot?.setAttribute('cy', String(value))
	})

	const releaseWidth = observeSparklineWidth(node, measure)
	function measure(next: number) {
		const measured = Math.round(next * 2) / 2
		if (measured > 0 && measured !== width) {
			width = measured
			onWidth(measured)
		}
	}

	function report(index: number | null, controlled = false) {
		if (index === observed && !(controlled && index !== frame.hover)) return
		observed = index
		onHover(index)
	}

	function pointer(event: PointerEvent) {
		if (frame.configuration.interactive === false) return
		const rect = node.getBoundingClientRect()
		if (rect.width <= 0) return
		report(
			sparklineIndexAtX(
				((event.clientX - rect.left) / rect.width) * frame.width,
				{
					count: frame.configuration.data.length,
					width: frame.width,
					padding: sparklinePadding(frame.configuration),
					kind: sparklineKind(frame.configuration),
				},
			),
		)
	}

	function leave() {
		report(null)
	}

	function keyboard(event: KeyboardEvent) {
		if (
			frame.configuration.interactive === false ||
			frame.configuration.data.length === 0
		)
			return
		const last = frame.configuration.data.length - 1
		const index = frame.hover ?? observed ?? 0
		let next: number | null
		switch (event.key) {
			case 'Home':
				next = 0
				break
			case 'End':
				next = last
				break
			case 'ArrowRight':
				next = Math.min(last, index + 1)
				break
			case 'ArrowLeft':
				next = Math.max(0, index - 1)
				break
			case 'Escape':
				if (frame.hover === null) return
				next = null
				break
			default:
				return
		}
		event.preventDefault()
		report(next, true)
	}

	const enter = () => {
		const group = node.querySelector('[data-sparkline-entrance]')
		const props = frame.configuration
		const duration = props.animationDuration ?? 900
		if (
			group === null ||
			props.animate === false ||
			duration <= 0 ||
			typeof group.animate !== 'function'
		)
			return
		const limit = reducedMotion.matches
		const values = limit
			? [{ opacity: 0 }, { opacity: 1 }]
			: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }]
		mountedAnimation = group.animate(values, {
			duration: limit ? 200 : duration,
			easing: limit
				? 'ease-out'
				: (props.animationEasing ?? 'cubic-bezier(0.85, 0, 0.15, 1)'),
		})
	}

	function paint(layout: typeof prior) {
		node
			.querySelector('[data-sparkline-stroke]')
			?.setAttribute('d', sparklineStrokePath(frame.configuration, layout))
		node
			.querySelector('[data-sparkline-fill]')
			?.setAttribute('d', sparklineFillPath(frame.configuration, layout))
	}

	function update(next: SparklineFrame) {
		const previous = frame
		frame = next
		const prevGuide = guide
		const prevDot = dot
		guide = node.querySelector('[data-sparkline-guide]')
		dot = node.querySelector('[data-sparkline-dot]')
		// Sync newly mounted guide/dot nodes (e.g. `dot` toggled false -> true while hovered).
		if (guide !== null && guide !== prevGuide) {
			guide.setAttribute('transform', `translate(${motionX.get()} 0)`)
		}
		if (dot !== null && dot !== prevDot) {
			dot.setAttribute('cy', String(motionY.get()))
		}
		const props = frame.configuration
		const geometry = sparklineLayout(props, frame.width)
		const last = previous.configuration
		const sameFrame =
			previous.width === next.width &&
			props.height === last.height &&
			props.kind === last.kind &&
			props.curve === last.curve &&
			props.barGap === last.barGap &&
			props.barRadius === last.barRadius &&
			props.yDomain?.[0] === last.yDomain?.[0] &&
			props.yDomain?.[1] === last.yDomain?.[1] &&
			JSON.stringify(props.padding) === JSON.stringify(last.padding)
		const contentChanged =
			previous.configuration.data.length !== props.data.length ||
			props.data.some(
				({ value }, index) =>
					previous.configuration.data[index]?.value !== value,
			)
		if (contentChanged || !sameFrame) view.cancelAnimationFrame(frameId)
		const duration = props.dataTransitionDuration ?? 500
		if (
			contentChanged &&
			props.animate !== false &&
			!reducedMotion.matches &&
			duration > 0 &&
			sameFrame
		) {
			const source = prior
			const started = view.performance.now()
			const advance = (now: number) => {
				const progress = Math.min(1, Math.max(0, (now - started) / duration))
				const eased =
					progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
				prior = interpolateSparklineLayout(source, geometry, eased)
				paint(prior)
				if (progress < 1) frameId = view.requestAnimationFrame(advance)
			}
			advance(started)
		} else if (contentChanged || !sameFrame) {
			prior = geometry
			paint(geometry)
		}

		// Consume the initial unmeasured->measured width jump once; later resizes spring like upstream.
		const isInitialMeasure =
			initialMeasurePending && previous.width !== frame.width
		if (isInitialMeasure) initialMeasurePending = false

		const point =
			frame.hover === null ? undefined : geometry.points[frame.hover]
		if (point === undefined || !Number.isFinite(point.y)) {
			releaseSpring?.()
			releaseSpring = undefined
			mountedSpring = undefined
			return
		}

		const nextStiffness = props.springConfig?.stiffness ?? 300
		const nextDamping = props.springConfig?.damping ?? 30
		const springConfigChanged =
			mountedSpring !== undefined &&
			(mountedSpring.stiffness !== nextStiffness ||
				mountedSpring.damping !== nextDamping)
		if (springConfigChanged && releaseSpring !== undefined) {
			releaseSpring()
			releaseSpring = undefined
			mountedSpring = undefined
		}

		if (
			point.x === x &&
			point.y === y &&
			previous.hover !== null &&
			previous.width === frame.width &&
			!springConfigChanged
		)
			return
		x = point.x
		y = point.y
		if (
			previous.hover === null ||
			isInitialMeasure ||
			reducedMotion.matches ||
			props.hoverTransition === false
		) {
			releaseSpring?.()
			releaseSpring = undefined
			mountedSpring = undefined
			motionX.jump(x)
			motionY.jump(y)
			return
		}
		if (releaseSpring === undefined) {
			const spring = { stiffness: nextStiffness, damping: nextDamping }
			mountedSpring = spring
			const releaseX = attachSpring(motionX, motionX.get(), spring)
			const releaseY = attachSpring(motionY, motionY.get(), spring)
			releaseSpring = () => {
				releaseX()
				releaseY()
				motionX.stop()
				motionY.stop()
				mountedSpring = undefined
			}
		}
		motionX.set(x)
		motionY.set(y)
	}

	const preferenceChanged = () => {
		if (!reducedMotion.matches) return
		view.cancelAnimationFrame(frameId)
		mountedAnimation?.cancel()
		releaseSpring?.()
		releaseSpring = undefined
		mountedSpring = undefined
		motionX.jump(x)
		motionY.jump(y)
		prior = sparklineLayout(frame.configuration, frame.width)
		paint(prior)
	}
	reducedMotion.addEventListener('change', preferenceChanged)
	node.addEventListener('pointermove', pointer)
	node.addEventListener('pointerleave', leave)
	node.addEventListener('blur', leave, true)
	node.addEventListener('keydown', keyboard)
	// Position guide and dot immediately on first mount when a controlled `hoverIndex` is already set.
	const initialPoint =
		initial.hover === null ? undefined : prior.points[initial.hover]
	if (initialPoint !== undefined && Number.isFinite(initialPoint.y)) {
		x = initialPoint.x
		y = initialPoint.y
		motionX.jump(x)
		motionY.jump(y)
	}
	const initialRectWidth = node.getBoundingClientRect().width
	if (initial.configuration.width === undefined && initialRectWidth > 0) {
		const measured = Math.round(initialRectWidth * 2) / 2
		if (measured !== initial.width) initialMeasurePending = true
	}
	measure(initialRectWidth)
	const enterFrame = view.requestAnimationFrame(enter)
	return {
		update,
		destroy() {
			releaseWidth()
			reducedMotion.removeEventListener('change', preferenceChanged)
			releaseSpring?.()
			moveX()
			moveY()
			view.cancelAnimationFrame(frameId)
			view.cancelAnimationFrame(enterFrame)
			mountedAnimation?.cancel()
			node.removeEventListener('pointermove', pointer)
			node.removeEventListener('pointerleave', leave)
			node.removeEventListener('blur', leave, true)
			node.removeEventListener('keydown', keyboard)
		},
	}
}
