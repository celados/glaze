import type { StyleXStyles } from '@stylexjs/stylex'
import type { AnimationPlaybackControls } from 'motion'

import { animate, delay, inView, scopeMotion } from 'motion'

import { easeOut } from '../../shared/presets'
import { applyStyles, span } from '../../shared/text-dom.motion'
import { textMotionStyles as s } from '../../shared/text-motion'

// beUI animated-number, number-ticker and digit-swap at pinned revision; MIT.
export type AnimatedNumberOptions = {
	value: number
	duration?: number
	format?: (n: number) => string
	startOnView?: boolean
}
/** The text a server (or no-JS) render shows: the settled value. */
export function animatedNumberText(options: AnimatedNumberOptions) {
	return (options.format ?? ((n) => Math.round(n).toLocaleString()))(
		options.value,
	)
}
/**
 * `hydrated`: the element arrived with the server's settled text (Solid sees it
 * on the element). Such a number keeps that value instead of counting up from 0
 * again, and only later changes animate.
 */
export function attachAnimatedNumber(
	root: HTMLElement,
	options: AnimatedNumberOptions,
	hydrated = root.firstChild !== null,
) {
	root.replaceChildren()
	const media = matchMedia('(prefers-reduced-motion: reduce)'),
		life = scopeMotion()
	let current = options,
		value = hydrated ? options.value : 0,
		armed = hydrated || options.startOnView === false,
		controls: AnimationPlaybackControls | undefined
	const render = life.bind(() => {
		controls?.stop()
		const format = current.format ?? ((n) => Math.round(n).toLocaleString())
		if (media.matches) {
			value = current.value
			root.textContent = format(value)
			return
		}
		if (!armed) {
			root.textContent = format(value)
			return
		}
		if (value === current.value) {
			root.textContent = format(value)
			return
		}
		controls = animate(value, current.value, {
			duration: current.duration ?? 1.2,
			ease: easeOut,
			onUpdate(next) {
				value = next
				root.textContent = format(next)
			},
		})
	})
	render()
	life.run(() =>
		inView(
			root,
			() => {
				if (!armed) {
					armed = true
					render()
				}
			},
			{ amount: 0.6 },
		),
	)
	media.addEventListener('change', render)
	return {
		update(next: AnimatedNumberOptions) {
			current = next
			armed ||= next.startOnView === false
			render()
		},
		dispose() {
			life.stop()
			media.removeEventListener('change', render)
		},
	}
}
export type NumberTickerOptions = {
	digitClassName?: string
	digitStyles?: StyleXStyles
	value: number
	pad?: number
	duration?: number
	stagger?: number
	startOnView?: boolean
	prefix?: string
	suffix?: string
	blur?: boolean
	locale?: boolean
	format?: (n: number) => string
}
function tickerText(options: NumberTickerOptions) {
	const rounded = Math.round(options.value)
	const text = options.format
		? options.format(rounded)
		: options.locale
			? rounded.toLocaleString()
			: String(rounded)
	return options.pad ? text.padStart(options.pad, '0') : text
}
export function numberTickerText(options: NumberTickerOptions) {
	return `${options.prefix ?? ''}${tickerText(options)}${options.suffix ?? ''}`
}
export function attachNumberTicker(
	root: HTMLElement,
	options: NumberTickerOptions,
) {
	root.replaceChildren()
	const media = matchMedia('(prefers-reduced-motion: reduce)'),
		readable = span(s.sr),
		visual = span(s.row),
		prefix = span(),
		suffix = span()
	visual.setAttribute('aria-hidden', 'true')
	visual.appendChild(prefix)
	visual.appendChild(suffix)
	root.appendChild(readable)
	root.appendChild(visual)
	type Slot = {
		root: HTMLElement
		column?: HTMLElement
		digit: string
		controls?: AnimationPlaybackControls
	}
	const slots = new Map<number, Slot>()
	let current = options,
		armed = options.startOnView === false,
		entered = false,
		cancelEntered = () => {}
	const life = scopeMotion()
	const render = life.bind(() => {
		const text = tickerText(current),
			duration = current.duration ?? 0.9,
			stagger = current.stagger ?? 0.04
		readable.textContent = `${current.prefix ?? ''}${text}${current.suffix ?? ''}`
		prefix.textContent = current.prefix ?? ''
		suffix.textContent = current.suffix ?? ''
		const chars = text.split('')
		for (const [place, slot] of slots)
			if (place >= chars.length) {
				slot.controls?.stop()
				slot.root.remove()
				slots.delete(place)
			}
		chars.forEach((char, i) => {
			const place = chars.length - 1 - i,
				isDigit = /\d/.test(char)
			let slot = slots.get(place)
			if (slot && Boolean(slot.column) !== isDigit) {
				slot.controls?.stop()
				slot.root.remove()
				slots.delete(place)
				slot = undefined
			}
			if (!slot) {
				const node = span(isDigit ? s.digit : s.inline),
					column = isDigit ? span(s.column) : undefined
				if (column) {
					for (let digit = 0; digit < 10; digit++)
						column.appendChild(span(s.numeral, String(digit)))
					node.appendChild(column)
				}
				slot = { root: node, column, digit: '' }
				slots.set(place, slot)
			}
			if (isDigit) {
				applyStyles(slot.root, s.digit, current.digitStyles)
				if (current.digitClassName)
					slot.root.className += ` ${current.digitClassName}`
			}
			visual.insertBefore(slot.root, suffix)
			if (!slot.column) {
				slot.root.textContent = char
				slot.digit = char
				return
			}
			const target = armed ? char : '0',
				delay = entered ? 0 : i * stagger
			if (slot.digit === target && !media.matches) return
			slot.controls?.stop()
			slot.digit = target
			if (media.matches) {
				slot.column.style.transform = `translateY(-${Number(target) * 1.1}em)`
				slot.column.style.filter = 'none'
			} else {
				slot.controls = animate(
					slot.column,
					{
						y: `-${Number(target) * 1.1}em`,
						...(current.blur ? { filter: ['blur(10px)', 'blur(0px)'] } : {}),
					},
					{
						duration,
						delay,
						ease: easeOut,
						filter: {
							duration: Math.min(duration * 0.75, 0.32),
							delay,
							ease: easeOut,
						},
					},
				)
			}
		})
		if (armed && !entered) {
			cancelEntered()
			cancelEntered = delay(
				() => {
					entered = true
				},
				duration + chars.length * stagger,
			)
		}
	})
	render()
	life.run(() =>
		inView(
			root,
			() => {
				if (!armed) {
					armed = true
					render()
				}
			},
			{ amount: 0.6 },
		),
	)
	const preference = () => {
		for (const slot of slots.values()) slot.digit = ''
		render()
	}
	media.addEventListener('change', preference)
	return {
		update(next: NumberTickerOptions) {
			current = next
			armed ||= next.startOnView === false
			render()
		},
		dispose() {
			life.stop()
			media.removeEventListener('change', preference)
			root.replaceChildren()
		},
	}
}
export type DigitSwapOptions = {
	value: string | number
	animationKey?: string | number
	direction?: 'up' | 'down'
	duration?: number
	stagger?: number
	suffixLength?: number
	glyphClass?: string
	suffixClass?: string
	glyphStyles?: StyleXStyles
	suffixStyles?: StyleXStyles
}
export function digitSwapText(options: DigitSwapOptions) {
	return String(options.value)
}
export function attachDigitSwap(root: HTMLElement, options: DigitSwapOptions) {
	root.replaceChildren()
	const media = matchMedia('(prefers-reduced-motion: reduce)'),
		readable = span(s.sr),
		visual = span(s.row)
	visual.setAttribute('aria-hidden', 'true')
	root.appendChild(readable)
	root.appendChild(visual)
	root.setAttribute('data-slot', 'digit-swap')
	let current = options,
		life = scopeMotion(),
		mounted = false
	type Slot = { root: HTMLElement; glyph?: HTMLElement; key: string }
	const slots: Slot[] = []
	const draw = () => {
		const text = String(current.value),
			chars = Array.from(text),
			suffixStart = Math.max(
				0,
				text.length - Math.max(0, current.suffixLength ?? 0),
			),
			direction = current.direction ?? 'up'
		readable.textContent = text
		root.setAttribute('data-direction', direction)
		while (slots.length > chars.length) slots.pop()?.root.remove()
		chars.forEach((char, position) => {
			let slot = slots[position]
			if (!slot) {
				slot = { root: span(char === ' ' ? s.space : s.slot), key: '' }
				slots.push(slot)
				visual.appendChild(slot.root)
			}
			const key = `${char}-${current.animationKey ?? ''}`
			if (char === ' ') {
				slot.root.replaceChildren()
				slot.key = key
				slot.glyph = undefined
				slot.root.className = span(s.space).className
				return
			}
			slot.root.className = span(s.slot).className
			slot.root.setAttribute('data-slot', 'digit-swap-glyph')
			if (slot.key === key) {
				if (slot.glyph) {
					applyStyles(
						slot.glyph,
						s.glyph,
						current.glyphStyles,
						position >= suffixStart && current.suffixStyles,
					)
					slot.glyph.className = [
						slot.glyph.className,
						current.glyphClass,
						position >= suffixStart ? current.suffixClass : '',
					]
						.filter(Boolean)
						.join(' ')
				}
				return
			}
			const previous = slot.glyph,
				glyph = span(s.glyph, char)
			applyStyles(
				glyph,
				s.glyph,
				current.glyphStyles,
				position >= suffixStart && current.suffixStyles,
			)
			glyph.className = [
				glyph.className,
				current.glyphClass,
				position >= suffixStart ? current.suffixClass : '',
			]
				.filter(Boolean)
				.join(' ')
			slot.key = key
			slot.glyph = glyph
			slot.root.appendChild(glyph)
			if (!mounted) {
				previous?.remove()
				return
			}
			const duration = media.matches
					? Math.min(current.duration ?? 0.18, 0.12)
					: (current.duration ?? 0.18),
				wait = media.matches ? 0 : position * (current.stagger ?? 0.006)
			if (previous) {
				const exit = animate(
					previous,
					{
						opacity: 0,
						transform: media.matches
							? 'none'
							: `translateY(${direction === 'up' ? '-45%' : '45%'})`,
					},
					{ duration, delay: wait, ease: easeOut },
				)
				void exit.finished.then(() => previous.remove())
				delay(() => previous.remove(), duration + wait + 0.05)
			}
			animate(
				glyph,
				{
					opacity: [0, 1],
					transform: media.matches
						? ['none', 'none']
						: [
								`translateY(${direction === 'up' ? '45%' : '-45%'})`,
								'translateY(0%)',
							],
				},
				{ duration, delay: wait, ease: easeOut },
			)
		})
		mounted = true
	}
	// Animations and exit timers started while drawing belong to the current preference.
	const render = () => life.run(draw)
	render()
	const preference = () => {
		life.stop()
		life = scopeMotion()
		for (const slot of slots) {
			for (const node of Array.from(slot.root.children))
				if (node !== slot.glyph) node.remove()
			slot.glyph?.style.removeProperty('transform')
			slot.glyph?.style.removeProperty('opacity')
		}
	}
	media.addEventListener('change', preference)
	return {
		update(next: DigitSwapOptions) {
			current = next
			render()
		},
		dispose() {
			life.stop()
			media.removeEventListener('change', preference)
			root.replaceChildren()
		},
	}
}
