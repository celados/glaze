import { animate, motionValue, scroll, type MotionValue } from 'motion'

import { easeOut } from '../../shared/presets'
const FOLLOW = {
	type: 'spring' as const,
	stiffness: 120,
	damping: 30,
	mass: 0.6,
}
export interface ScrollRevealOptions {
	y?: number
	blur?: number
	duration?: number
	delay?: number
	once?: boolean
	amount?: 'some' | 'all' | number
	root?: Element | null
}
export function attachScrollReveal(
	element: HTMLElement,
	initial: ScrollRevealOptions = {},
) {
	let options = initial,
		observer: IntersectionObserver | undefined,
		visible = false,
		seen = false,
		animation: ReturnType<typeof animate> | undefined
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const paint = () => {
		animation?.stop()
		animation = animate(
			element,
			{
				opacity: visible ? 1 : 0,
				y: reduced.matches || visible ? 0 : (options.y ?? 16),
				filter:
					reduced.matches || visible
						? 'blur(0px)'
						: `blur(${options.blur ?? 8}px)`,
			},
			{
				duration: options.duration ?? 0.6,
				delay: options.delay ?? 0,
				ease: easeOut,
				y: reduced.matches ? { duration: 0, delay: 0 } : undefined,
				filter: reduced.matches ? { duration: 0, delay: 0 } : undefined,
			},
		)
	}
	const observe = () => {
		observer?.disconnect()
		const amount = options.amount ?? 0.3
		observer = new IntersectionObserver(
			(entries) => {
				const entry = entries[0]
				const next =
					entry.isIntersecting &&
					(amount === 'all'
						? entry.intersectionRatio >= 1
						: typeof amount === 'number'
							? entry.intersectionRatio >= amount
							: true)
				visible = next || (seen && options.once !== false)
				if (next) seen = true
				paint()
				if (seen && options.once !== false) observer?.disconnect()
			},
			{
				root: options.root,
				threshold: amount === 'some' ? 0 : amount === 'all' ? 1 : amount,
			},
		)
		observer.observe(element)
	}
	element.style.opacity = '0'
	if (!reduced.matches) {
		element.style.transform = `translateY(${options.y ?? 16}px)`
		element.style.filter = `blur(${options.blur ?? 8}px)`
	}
	reduced.addEventListener('change', paint)
	observe()
	return {
		update(next: ScrollRevealOptions) {
			options = next
			observe()
			paint()
		},
		dispose() {
			observer?.disconnect()
			animation?.stop()
			reduced.removeEventListener('change', paint)
		},
	}
}
export interface ParallaxOptions {
	speed?: number
	axis?: 'x' | 'y'
	container?: HTMLElement | null
	spring?: boolean
}
export function attachParallax(
	element: HTMLElement,
	initial: ParallaxOptions = {},
) {
	let options = initial,
		unsubscribe: (() => void) | undefined,
		animation: ReturnType<typeof animate> | undefined,
		lastProgress = 0
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		value = motionValue(reduced.matches ? 0 : (initial.speed ?? 0.3) * 100)
	const render = () => {
			element.style.transform =
				options.axis === 'x'
					? `translateX(${value.get()}px)`
					: `translateY(${value.get()}px)`
		},
		stopRender = value.on('change', render)
	const follow = () => {
		animation?.stop()
		const target = reduced.matches
			? 0
			: (options.speed ?? 0.3) * 100 * (1 - 2 * lastProgress)
		if (reduced.matches || options.spring === false) value.set(target)
		else animation = animate(value, target, FOLLOW)
	}
	const connect = () => {
		unsubscribe?.()
		unsubscribe = scroll(
			(progress: number) => {
				lastProgress = progress
				follow()
			},
			{
				container: options.container ?? undefined,
				target: element,
				offset: ['start end', 'end start'],
			},
		)
	}
	render()
	reduced.addEventListener('change', follow)
	connect()
	return {
		update(next: ParallaxOptions) {
			const changed = next.container !== options.container
			options = next
			if (changed) connect()
			follow()
			// An axis change can leave the numeric MotionValue unchanged.
			render()
		},
		dispose() {
			animation?.stop()
			unsubscribe?.()
			stopRender()
			value.destroy()
			reduced.removeEventListener('change', follow)
		},
	}
}
export interface ScrollProgressOptions {
	progress: MotionValue<number>
	spring?: boolean
	variant?: 'bar' | 'circle'
	size?: number
	thickness?: number
}
export function attachScrollProgress(
	element: HTMLElement | SVGElement,
	initial: ScrollProgressOptions,
) {
	let options = initial,
		unsubscribe: (() => void) | undefined,
		animation: ReturnType<typeof animate> | undefined
	const value = motionValue(options.progress.get()),
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const render = () => {
			if (options.variant === 'circle') {
				const circumference =
					(2 * Math.PI * ((options.size ?? 40) - (options.thickness ?? 3))) / 2
				element.style.strokeDashoffset = String(
					circumference * (1 - value.get()),
				)
			} else element.style.transform = `scaleX(${value.get()})`
		},
		stopRender = value.on('change', render)
	const follow = () => {
		animation?.stop()
		if (options.spring === false || reduced.matches)
			value.set(options.progress.get())
		else animation = animate(value, options.progress.get(), FOLLOW)
		render()
	}
	const connect = () => {
		unsubscribe?.()
		unsubscribe = options.progress.on('change', follow)
		follow()
	}
	reduced.addEventListener('change', follow)
	connect()
	return {
		update(next: ScrollProgressOptions) {
			const changed = next.progress !== options.progress
			options = next
			if (changed) connect()
			else follow()
		},
		dispose() {
			animation?.stop()
			unsubscribe?.()
			stopRender()
			value.destroy()
			reduced.removeEventListener('change', follow)
		},
	}
}
