import type { MotionScope } from 'motion'

import { colors } from '@celados/glaze/tokens.stylex'
import { animate, delay, inView, scopeMotion } from 'motion'

import { easeInOut, easeOut, buttonSwapSpring } from './presets'
import { span } from './text-dom.motion'
import { textMotionStyles as s } from './text-motion'

// beUI text-reveal, text-scramble, chromatic-text-reveal and action-swap (cascade); MIT.
export type TextRevealOptions = {
	text: string | string[]
	split?: 'word' | 'char'
	stagger?: number
	delay?: number
	blur?: number
	yOffset?: string | number
	spring?: { stiffness?: number; damping?: number; mass?: number }
	once?: boolean
	whileInView?: boolean
}
function textWordGroups(line: string) {
	return (line.match(/\S+\s*|\s+/g) ?? []).map((chunk) => {
		const text = chunk.replace(/\s+$/, '')
		return { text, trailing: chunk.slice(text.length) }
	})
}
export function attachTextReveal(
	root: HTMLElement,
	options: TextRevealOptions,
) {
	const media = matchMedia('(prefers-reduced-motion: reduce)')
	const units: HTMLElement[] = [],
		lines: HTMLElement[] = []
	const contentStart = root.firstChild
	for (const line of Array.isArray(options.text)
		? options.text
		: [options.text]) {
		const lineNode = span(s.block)
		root.insertBefore(lineNode, contentStart)
		lines.push(lineNode)
		for (const group of textWordGroups(line)) {
			const whole = group.text + group.trailing
			if (options.split === 'char') {
				const word = span(s.group)
				lineNode.appendChild(word)
				for (const char of Array.from(whole)) {
					const node = span(s.unit, char)
					word.appendChild(node)
					units.push(node)
				}
			} else {
				const node = span(s.unit, whole)
				lineNode.appendChild(node)
				units.push(node)
			}
		}
	}
	let visible = !options.whileInView,
		entered = false
	const play = () => {
		units.forEach((node, index) => {
			const delay = (options.delay ?? 0) + index * (options.stagger ?? 0.09)
			if (!visible) {
				node.style.opacity = '0'
				return
			}
			if (media.matches) {
				node.style.transform = 'none'
				node.style.filter = 'none'
				animate(
					node,
					{ opacity: [0, 1] },
					{ duration: 0.25, delay: delay * 0.3, ease: easeOut },
				)
				return
			}
			animate(
				node,
				{
					y: [options.yOffset ?? '40%', 0],
					opacity: [0, 1],
					filter: [`blur(${options.blur ?? 12}px)`, 'blur(0px)'],
				},
				{
					y: {
						type: 'spring',
						stiffness: 140,
						damping: 26,
						mass: 1.2,
						...options.spring,
						delay,
					},
					opacity: { duration: 0.7, ease: easeOut, delay },
					filter: { duration: 0.9, ease: easeOut, delay },
				},
			)
		})
	}
	// Each replay restarts the whole stagger, so it refreshes one playback scope.
	const playback = scopeMotion(play)
	const life = scopeMotion(() => {
		if (options.whileInView)
			inView(
				root,
				() => {
					visible = true
					entered = true
					playback.refresh()
					return () => {
						if (options.once === false) {
							visible = false
							playback.refresh()
						}
					}
				},
				{ amount: 0.4 },
			)
		const preference = () => {
			if (entered || !options.whileInView) visible = true
			playback.refresh()
		}
		media.addEventListener('change', preference)
		return () => media.removeEventListener('change', preference)
	})
	return () => {
		life.stop()
		playback.stop()
		for (const line of lines) line.remove()
	}
}
export type TextScrambleOptions = {
	text: string
	duration?: number
	glyphs?: string
}
export function attachTextScramble(
	root: HTMLElement,
	options: TextScrambleOptions,
) {
	const media = matchMedia('(prefers-reduced-motion: reduce)'),
		readable = span(s.sr),
		visual = span(s.group)
	visual.setAttribute('aria-hidden', 'true')
	root.appendChild(readable)
	root.appendChild(visual)
	let current = options,
		frame = 0
	const settle = () => {
		cancelAnimationFrame(frame)
		readable.textContent = current.text
		visual.textContent = current.text
	}
	const update = (next: TextScrambleOptions) => {
		const changed =
			next.text !== current.text ||
			next.duration !== current.duration ||
			next.glyphs !== current.glyphs
		current = next
		settle()
		const glyphs = next.glyphs ?? 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$?/'
		if (!changed || media.matches || !glyphs) return
		const characters = next.text.split(''),
			started = performance.now(),
			duration =
				next.duration ?? Math.min(760, Math.max(420, characters.length * 32))
		let last = 0
		const tick = (now: number) => {
			if (now - last >= 40) {
				last = now
				const settled = Math.floor(
					Math.min((now - started) / duration, 1) * characters.length,
				)
				visual.textContent = characters
					.map((char, i) =>
						i < settled || char === ' '
							? char
							: glyphs[Math.floor(Math.random() * glyphs.length)],
					)
					.join('')
			}
			if (now - started < duration) frame = requestAnimationFrame(tick)
			else visual.textContent = next.text
		}
		frame = requestAnimationFrame(tick)
	}
	settle()
	media.addEventListener('change', settle)
	return {
		update,
		dispose() {
			cancelAnimationFrame(frame)
			media.removeEventListener('change', settle)
			root.replaceChildren()
		},
	}
}
export function attachTextCascade(root: HTMLElement, initial: string) {
	const media = matchMedia('(prefers-reduced-motion: reduce)'),
		measure = span(s.measure),
		readable = span(s.sr)
	measure.setAttribute('aria-hidden', 'true')
	root.appendChild(measure)
	root.appendChild(readable)
	let active: HTMLElement | undefined,
		text = initial
	const life = scopeMotion()
	const render = life.bind((next: string, entrance: boolean) => {
		text = next
		// Match visible letter slots: whole-string kerning measures a different width.
		measure.replaceChildren(
			...next.split('').map((char) => span(s.group, char)),
		)
		readable.textContent = next
		const previous = active,
			layer = span(s.cascadeLayer)
		layer.setAttribute('aria-hidden', 'true')
		for (const char of next.split('')) layer.appendChild(span(s.unit, char))
		active = layer
		root.appendChild(layer)
		if (media.matches || !entrance) {
			previous?.remove()
			return
		}
		if (previous) {
			const children = Array.from(previous.children)
			children.forEach((char, i) => {
				void animate(
					char,
					{ opacity: 0, y: '-105%', filter: 'blur(3px)' },
					{ duration: 0.16, ease: easeOut, delay: i * 0.025 * 0.5 },
				)
			})
			delay(
				() => previous.remove(),
				0.16 + Math.max(0, children.length - 1) * 0.0125,
			)
		}
		Array.from(layer.children).forEach((char, i) => {
			void animate(
				char,
				{
					opacity: [0, 1],
					y: ['105%', '0%'],
					filter: ['blur(3px)', 'blur(0px)'],
				},
				{ type: 'spring', ...buttonSwapSpring, delay: i * 0.025 },
			)
		})
	})
	const preference = () => {
		// Drop in-flight work; the layers it animated are removed below.
		life.refresh()
		for (const child of Array.from(root.children))
			if (child !== measure && child !== readable) child.remove()
		active = undefined
		render(text, false)
	}
	render(initial, false)
	media.addEventListener('change', preference)
	return {
		update(next: string, force = false) {
			if (force || next !== text) render(next, true)
		},
		dispose() {
			life.stop()
			media.removeEventListener('change', preference)
			root.replaceChildren()
		},
	}
}
export type ChromaticOptions = {
	prefix: string
	words: string[]
	colors?: string[]
	foregroundColor?: string
	duration?: number
	delay?: number
	pauseDuration?: number
	loop?: boolean
	startOnView?: boolean
	once?: boolean
	inViewMargin?:
		| `${number}px`
		| `${number}px ${number}px`
		| `${number}px ${number}px ${number}px ${number}px`
}
function chromaticGradient(
	palette: string[] = [],
	foreground: string = colors.foreground,
) {
	const colorsToUse = palette.length
		? palette
		: ['#60a5fa', '#818cf8', '#c084fc', '#fb7185', '#fbbf24']
	const stops = colorsToUse.map((color, i) => {
		const offset =
			colorsToUse.length === 1 ? 0 : -14 + (i / (colorsToUse.length - 1)) * 28
		return `${color} calc(var(--chromatic-sweep) ${offset < 0 ? '-' : '+'} ${Number(Math.abs(offset).toFixed(2))}%)`
	})
	return `linear-gradient(90deg, ${foreground} 0%, ${foreground} calc(var(--chromatic-sweep) - 14%), ${stops.join(', ')}, transparent calc(var(--chromatic-sweep) + 14%), transparent 100%)`
}
export function attachChromaticReveal(
	root: HTMLElement,
	options: ChromaticOptions,
) {
	const media = matchMedia('(prefers-reduced-motion: reduce)')
	const prefix = span(
		s.nowrap,
		options.prefix + (options.words.length ? '\u00a0' : ''),
	)
	root.appendChild(prefix)
	if (!options.words.length) return () => root.replaceChildren()
	const grid = span(s.wordGrid),
		readable = span(s.sr),
		word = span(
			s.sweep(chromaticGradient(options.colors, options.foregroundColor)),
		)
	for (const text of new Set(options.words)) {
		const node = span(s.wordMeasure, text)
		node.setAttribute('aria-hidden', 'true')
		grid.appendChild(node)
	}
	word.setAttribute('aria-hidden', 'true')
	grid.appendChild(word)
	grid.appendChild(readable)
	root.appendChild(grid)
	let index = 0,
		visible = options.startOnView === false,
		generation = 0
	const reveal = ({ bind }: MotionScope) => {
		const current = ++generation
		word.textContent = options.words[index]
		readable.textContent = options.words[index]
		word.style.setProperty('--chromatic-sweep', media.matches ? '114%' : '-14%')
		if (media.matches) {
			word.style.opacity = '1'
			word.style.filter = 'none'
			word.style.transform = 'none'
			return
		}
		if (!visible) return
		animate(
			word,
			{ opacity: [0.56, 1], filter: ['blur(6px)', 'blur(0px)'], y: [5, 0] },
			{
				opacity: { duration: 0.28, ease: easeOut },
				filter: { duration: 0.36, ease: easeOut },
				y: { duration: 0.36, ease: easeOut },
			},
		)
		const sweep = animate(
			word,
			{ '--chromatic-sweep': ['-14%', '114%'] },
			{
				duration: options.duration ?? 1.2,
				delay: options.delay ?? 0,
				ease: easeInOut,
			},
		)
		// Bound so the pause belongs to this run; a superseded run's late settlement schedules nothing.
		void sweep.finished.then(
			bind(() => {
				if (
					playback.state !== 'active' ||
					current !== generation ||
					media.matches ||
					!visible ||
					options.words.length < 2 ||
					(index === options.words.length - 1 && options.loop === false)
				)
					return
				delay(() => {
					index = (index + 1) % options.words.length
					playback.refresh()
				}, options.pauseDuration ?? 0.8)
			}),
		)
	}
	const playback = scopeMotion(reveal)
	const life = scopeMotion(() => {
		if (options.startOnView !== false)
			inView(
				root,
				() => {
					visible = true
					playback.refresh()
					return () => {
						if (options.once === false) {
							visible = false
							playback.refresh()
						}
					}
				},
				{ amount: 0.4, margin: options.inViewMargin },
			)
		const preference = () => playback.refresh()
		media.addEventListener('change', preference)
		return () => media.removeEventListener('change', preference)
	})
	return () => {
		life.stop()
		playback.stop()
		root.replaceChildren()
	}
}
