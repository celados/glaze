import Lenis from 'lenis'
import { motionValue, type MotionValue } from 'motion'

import { reducedMotionQuery } from '../../shared/media-query'
export type ScrollTarget = number | string | HTMLElement
export interface ScrollToOptions {
	offset?: number
	immediate?: boolean
	duration?: number
}
export interface SmoothScrollOptions {
	root?: boolean
	lerp?: number
	duration?: number
	orientation?: 'vertical' | 'horizontal'
	wheelMultiplier?: number
	touch?: boolean
}
export interface SmoothScrollApi {
	readonly lenis: Lenis | null
	scrollY: MotionValue<number>
	progress: MotionValue<number>
	velocity: MotionValue<number>
	scrollTo: (target: ScrollTarget, options?: ScrollToOptions) => void
}
type Source = Window | HTMLElement
const easeScroll = (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t))
export function createSmoothScroll(
	initial: SmoothScrollOptions = {},
	nativeOnly = false,
) {
	let options = initial,
		source: Source | undefined,
		content: HTMLElement | undefined,
		wrapper: HTMLElement | undefined,
		inner: HTMLElement | undefined,
		lenis: Lenis | null = null,
		cleanup: (() => void) | undefined,
		disposed = false
	// Created on first use: the factory also runs while rendering on the server.
	let reducedQuery: MediaQueryList | undefined,
		watching = false
	const reduced = () => (reducedQuery ??= matchMedia(reducedMotionQuery)),
		scrollY = motionValue(0),
		progress = motionValue(0),
		velocity = motionValue(0)
	const horizontal = () => options.orientation === 'horizontal'
	const metrics = () => {
		const target = source ?? window,
			windowSource = target instanceof Window,
			axis = horizontal()
		return {
			position: windowSource
				? axis
					? target.scrollX
					: target.scrollY
				: axis
					? target.scrollLeft
					: target.scrollTop,
			max: Math.max(
				0,
				windowSource
					? axis
						? document.documentElement.scrollWidth - innerWidth
						: document.documentElement.scrollHeight - innerHeight
					: axis
						? target.scrollWidth - target.clientWidth
						: target.scrollHeight - target.clientHeight,
			),
		}
	}
	const resolve = (target: ScrollTarget, offset: number) => {
		if (typeof target === 'number') return target + offset
		const owner = source instanceof HTMLElement ? source : document,
			node = typeof target === 'string' ? owner.querySelector(target) : target
		if (!(node instanceof HTMLElement)) return metrics().position
		const rect = node.getBoundingClientRect(),
			axis = horizontal(),
			container = source instanceof HTMLElement ? source : undefined,
			root = container?.getBoundingClientRect()
		// Rect deltas handle nested positioned descendants; offsetTop does not.
		return (
			(axis ? rect.left : rect.top) -
			(root
				? axis
					? root.left + container!.clientLeft
					: root.top + container!.clientTop
				: 0) +
			metrics().position +
			offset
		)
	}
	const api: SmoothScrollApi = {
		get lenis() {
			return lenis
		},
		scrollY,
		progress,
		velocity,
		scrollTo(target, settings = {}) {
			if (disposed) return
			if (lenis && !reduced().matches) {
				lenis.scrollTo(target, {
					offset: settings.offset,
					duration: settings.duration,
					immediate: settings.immediate,
				})
				return
			}
			const position = resolve(target, settings.offset ?? 0),
				behavior =
					reduced().matches || settings.immediate ? 'instant' : 'smooth'
			;(source ?? window).scrollTo(
				horizontal()
					? { left: position, behavior }
					: { top: position, behavior },
			)
		},
	}
	const connect = () => {
		source = wrapper ? (options.root === false ? wrapper : window) : undefined
		content = options.root === false ? inner : document.documentElement
		cleanup?.()
		cleanup = undefined
		lenis?.destroy()
		lenis = null
		if (!source || disposed) return
		if (!nativeOnly && !reduced().matches) {
			lenis = new Lenis({
				wrapper: source,
				content: content ?? document.documentElement,
				autoRaf: true,
				lerp: options.lerp ?? 0.1,
				duration: options.duration ?? 1.2,
				orientation: options.orientation ?? 'vertical',
				wheelMultiplier: options.wheelMultiplier ?? 1,
				smoothWheel: true,
				syncTouch: options.touch ?? false,
				easing: easeScroll,
			})
			const sync = (instance: Lenis) => {
				scrollY.set(instance.scroll)
				progress.set(instance.progress)
				velocity.set(instance.velocity)
			}
			lenis.on('scroll', sync)
			sync(lenis)
		} else {
			let last = metrics().position,
				time = performance.now(),
				timer: ReturnType<typeof setTimeout> | undefined
			const sync = () => {
				const { position, max } = metrics(),
					now = performance.now()
				scrollY.set(position)
				progress.set(max > 0 ? position / max : 0)
				velocity.set(((position - last) / (now - time || 16)) * 16)
				last = position
				time = now
				clearTimeout(timer)
				timer = setTimeout(() => velocity.set(0), 120)
			}
			sync()
			source.addEventListener('scroll', sync, { passive: true })
			window.addEventListener('resize', sync)
			const target = source
			cleanup = () => {
				target.removeEventListener('scroll', sync)
				window.removeEventListener('resize', sync)
				clearTimeout(timer)
			}
		}
	}
	return {
		api,
		attach(element: HTMLElement, child?: HTMLElement) {
			wrapper = element
			inner = child
			if (!watching) {
				watching = true
				reduced().addEventListener('change', connect)
			}
			connect()
		},
		update(next: SmoothScrollOptions) {
			const previous = JSON.stringify(options)
			options = next
			if (previous !== JSON.stringify(next)) connect()
		},
		dispose() {
			disposed = true
			cleanup?.()
			lenis?.destroy()
			lenis = null
			if (watching) reduced().removeEventListener('change', connect)
			scrollY.destroy()
			progress.destroy()
			velocity.destroy()
		},
	}
}
