import type {
	AnimationOptions,
	DOMKeyframesDefinition,
	MotionScope,
} from 'motion'

import { animate, scopeMotion } from 'motion'

import { easeInOut } from '../../shared/presets'
import { applyStyles, span } from '../../shared/text-dom.motion'
import { loaderStyles as s } from './styles'

// Derived from beUI components/motion/loader.tsx at 04d6f76; MIT notice in vendor/beui-LICENSE.
export const loaderVariants = [
	'spinner',
	'dots',
	'bars',
	'dot-matrix',
	'dither',
	'morph',
	'comet',
	'metaballs',
	'newton',
	'helix',
	'scramble',
	'percent',
	'ascii',
	'ascii-line',
	'ascii-braille',
	'ascii-blocks',
	'ascii-bounce',
] as const
export type LoaderVariant = (typeof loaderVariants)[number]
export type LoaderOptions = {
	variant?: LoaderVariant
	size?: number
	speed?: number
	label?: string
}
const asciiSets: Partial<Record<LoaderVariant, string[]>> = {
	ascii: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
	'ascii-line': ['|', '/', '-', '\\'],
	'ascii-braille': ['⣾', '⣽', '⣻', '⢿', '⡿', '⣟', '⣯', '⣷'],
	'ascii-blocks': [
		'▁',
		'▂',
		'▃',
		'▄',
		'▅',
		'▆',
		'▇',
		'█',
		'▇',
		'▆',
		'▅',
		'▄',
		'▃',
		'▂',
	],
	'ascii-bounce': ['⠁', '⠂', '⠄', '⡀', '⢀', '⠠', '⠐', '⠈'],
}
function ngonRadius(angle: number, n: number, phase = 0) {
	const segment = (2 * Math.PI) / n
	const local =
		((((angle - phase) % segment) + segment) % segment) - segment / 2
	return Math.cos(Math.PI / n) / Math.cos(local)
}
function morphPath(radiusAt: (angle: number) => number) {
	return (
		Array.from({ length: 24 }, (_, i) => {
			const angle = (i / 24) * 2 * Math.PI - Math.PI / 2
			const radius = Math.min(1.05, radiusAt(angle))
			return `${i ? 'L' : 'M'}${(50 + Math.cos(angle) * 46 * radius).toFixed(2)} ${(50 + Math.sin(angle) * 46 * radius).toFixed(2)}`
		}).join(' ') + ' Z'
	)
}
const loaderMorphPaths = [
	morphPath(() => 1),
	morphPath((a) => ngonRadius(a, 4, Math.PI / 4)),
	morphPath((a) => ngonRadius(a, 3)),
	morphPath((a) => ngonRadius(a, 6)),
	morphPath((a) => ngonRadius(a, 4)),
]
function svg<K extends keyof SVGElementTagNameMap>(
	tag: K,
	attributes: Record<string, string | number> = {},
) {
	const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
	for (const [name, value] of Object.entries(attributes))
		node.setAttribute(name, String(value))
	return node
}
export function attachLoader(root: HTMLElement, options: LoaderOptions = {}) {
	let current = options
	const render = ({ media }: MotionScope) => {
		root.replaceChildren()
		const intervals: number[] = []
		const {
			variant = 'spinner',
			size = 32,
			speed = 1,
			label = 'Loading',
		} = current
		const reduce = media.reduce
		root.setAttribute('role', 'status')
		root.setAttribute('aria-label', label)
		const container = span(s.root)
		container.setAttribute('aria-hidden', 'true')
		root.appendChild(container)
		const play = (
			node: Element,
			frames: DOMKeyframesDefinition,
			duration = speed,
			delay = 0,
			extra: AnimationOptions = {},
		) => {
			animate(node, frames, {
				duration,
				delay,
				ease: easeInOut,
				repeat: Infinity,
				...extra,
			})
		}
		const timer = (callback: () => void, ms: number) => {
			intervals.push(window.setInterval(callback, ms))
		}
		const frames = asciiSets[variant]
		if (frames) {
			const node = span(s.mono(size), frames[0])
			container.appendChild(node)
			let frame = 0
			timer(
				() => {
					node.textContent = frames[++frame % frames.length]
				},
				((reduce ? speed * 2.5 : speed) / frames.length) * 1000,
			)
		} else if (variant === 'spinner') {
			const stroke = Math.max(2, size * 0.09),
				radius = (size - stroke) / 2
			const node = svg('svg', {
				width: size,
				height: size,
				viewBox: `0 0 ${size} ${size}`,
			})
			node.appendChild(
				svg('circle', {
					cx: size / 2,
					cy: size / 2,
					r: radius,
					fill: 'none',
					stroke: 'currentColor',
					'stroke-opacity': 0.2,
					'stroke-width': stroke,
				}),
			)
			node.appendChild(
				svg('path', {
					d: `M ${size / 2} ${size / 2 - radius} A ${radius} ${radius} 0 0 1 ${size / 2 + radius} ${size / 2}`,
					fill: 'none',
					stroke: 'currentColor',
					'stroke-width': stroke,
					'stroke-linecap': 'round',
				}),
			)
			container.appendChild(node)
			play(
				node,
				reduce ? { opacity: [1, 0.4, 1] } : { rotate: [0, 360] },
				reduce ? 1.4 : speed,
				0,
				{ ease: reduce ? easeInOut : 'linear' },
			)
		} else if (variant === 'dots' || variant === 'bars') {
			const bars = variant === 'bars',
				count = bars ? 4 : 3,
				width = size * (bars ? 0.16 : 0.24)
			const row = span(s.row(size * (bars ? 0.1 : 0.14), bars ? size : null))
			container.appendChild(row)
			for (let i = 0; i < count; i++) {
				const dot = span()
				applyStyles(dot, s.dot(width, bars ? size : width), bars && s.bar)
				row.appendChild(dot)
				play(
					dot,
					reduce
						? { opacity: [0.4, 1, 0.4] }
						: bars
							? { scaleY: [0.3, 1, 0.3] }
							: { y: [0, -size * 0.3, 0], opacity: [0.5, 1, 0.5] },
					speed,
					i * speed * (bars ? 0.12 : 0.16),
				)
			}
		} else if (variant === 'dot-matrix' || variant === 'dither') {
			const dither = variant === 'dither',
				n = dither ? 4 : 3,
				gap = dither ? Math.max(1, size * 0.05) : size * 0.14,
				cell = (size - gap * (n - 1)) / n
			const grid = span(s.grid(gap, n, cell))
			container.appendChild(grid)
			const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
			for (let i = 0; i < n * n; i++) {
				const dot = span(dither ? s.cell(cell) : s.dot(cell, cell))
				grid.appendChild(dot)
				const delay =
					(dither
						? bayer[i] / 16
						: ((i % n) + Math.floor(i / n)) / (2 * (n - 1))) * speed
				play(
					dot,
					reduce
						? { opacity: [0.3, 1, 0.3] }
						: dither
							? { opacity: [0.1, 1, 0.1] }
							: { opacity: [0.2, 1, 0.2], scale: [0.7, 1, 0.7] },
					speed,
					delay,
				)
			}
		} else if (variant === 'morph') {
			const node = svg('svg', {
					width: size,
					height: size,
					viewBox: '0 0 100 100',
				}),
				path = svg('path', { fill: 'currentColor', d: loaderMorphPaths[0] })
			node.appendChild(path)
			container.appendChild(node)
			// Equal SVG command counts preserve point-to-point interpolation and hold segments.
			play(
				node,
				reduce
					? { opacity: [1, 0.4, 1] }
					: {
							rotate: [0, 0, 72, 72, 144, 144, 216, 216, 288, 288, 360],
							scale: [1, 1, 0.88, 0.88, 1, 1, 0.88, 0.88, 1, 1, 1],
						},
				reduce ? 1.4 : speed * 5,
			)
			if (!reduce)
				play(
					path,
					{
						d: [
							...loaderMorphPaths.flatMap((p) => [p, p]),
							loaderMorphPaths[0],
						],
					},
					speed * 5,
				)
		} else if (variant === 'comet') {
			const node = span(s.square(size)),
				rotor = span(s.absolute)
			node.appendChild(rotor)
			container.appendChild(node)
			const head = size * 0.2,
				radius = size / 2 - head / 2
			for (let i = 0; i < 6; i++)
				rotor.appendChild(
					span(s.trail(head * (1 - i * 0.13), 1 - i * 0.16, -i * 15, radius)),
				)
			play(
				rotor,
				reduce ? { opacity: [1, 0.4, 1] } : { rotate: [0, 360] },
				reduce ? 1.4 : speed,
				0,
				{ ease: reduce ? easeInOut : 'linear' },
			)
		} else if (variant === 'metaballs') {
			const node = svg('svg', {
				width: size,
				height: size,
				viewBox: '0 0 100 100',
			})
			const id = `glaze-metaballs-${crypto.randomUUID()}`,
				defs = svg('defs'),
				filter = svg('filter', { id })
			filter.appendChild(
				svg('feGaussianBlur', {
					in: 'SourceGraphic',
					stdDeviation: 5,
					result: 'b',
				}),
			)
			filter.appendChild(
				svg('feColorMatrix', {
					in: 'b',
					values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8',
				}),
			)
			defs.appendChild(filter)
			const group = svg('g', { filter: `url(#${id})`, fill: 'currentColor' })
			node.appendChild(defs)
			node.appendChild(group)
			container.appendChild(node)
			for (let i = 0; i < 2; i++) {
				const dot = svg('circle', {
					cx: reduce ? (i ? 60 : 40) : i ? 70 : 30,
					cy: 50,
					r: 15,
				})
				group.appendChild(dot)
				play(
					dot,
					reduce
						? { opacity: [0.4, 1, 0.4] }
						: { cx: i ? [70, 30, 70] : [30, 70, 30] },
					speed * 1.6,
				)
			}
		} else if (variant === 'newton') {
			const d = size * 0.2,
				out = d * 1.1,
				row = span(s.row(0, d))
			container.appendChild(row)
			for (let i = 0; i < 5; i++) {
				const ball = span(s.dot(d, d))
				row.appendChild(ball)
				if (!reduce && (i === 0 || i === 4))
					play(
						ball,
						{ x: i === 0 ? [0, -out, 0, 0] : [0, 0, out, 0] },
						speed * 1.5,
						0,
						{ times: i === 0 ? [0, 0.28, 0.5, 1] : [0, 0.5, 0.78, 1] },
					)
			}
		} else if (variant === 'helix') {
			const node = span(s.square(size))
			container.appendChild(node)
			const dot = size * 0.14,
				amp = size * 0.32
			for (let row = 0; row < 7; row++)
				for (let strand = 0; strand < 2; strand++) {
					const point = span(
						s.helix(dot, size / 2 - dot / 2, (row / 6) * (size - dot)),
					)
					node.appendChild(point)
					play(
						point,
						reduce
							? { opacity: [0.4, 1, 0.4] }
							: strand
								? {
										x: [-amp, amp, -amp],
										scale: [0.5, 1, 0.5],
										opacity: [0.45, 1, 0.45],
									}
								: {
										x: [amp, -amp, amp],
										scale: [1, 0.5, 1],
										opacity: [1, 0.45, 1],
									},
						speed,
						(row / 7) * speed,
					)
				}
		} else if (variant === 'scramble') {
			const target = 'LOADING',
				glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/*#@',
				node = span(undefined, target)
			applyStyles(node, s.mono(size * 0.42), s.scramble)
			container.appendChild(node)
			if (!reduce) {
				let tick = 0
				timer(
					() => {
						const reveal = tick++ % (target.length + 4)
						node.textContent = target
							.split('')
							.map((char, i) =>
								i < reveal
									? char
									: glyphs[Math.floor(Math.random() * glyphs.length)],
							)
							.join('')
					},
					(speed / target.length) * 1000 * 0.55,
				)
			}
		} else if (variant === 'percent') {
			const node = span(s.percent(size)),
				labelNode = span(undefined, '0%'),
				track = span(s.track(size)),
				fill = span(s.fill)
			applyStyles(labelNode, s.mono(size * 0.42), s.percentLabel)
			fill.style.width = '0%'
			track.appendChild(fill)
			node.appendChild(labelNode)
			node.appendChild(track)
			container.appendChild(node)
			let elapsed = 0
			timer(() => {
				elapsed += 40
				const percent = Math.min(
					100,
					Math.round((elapsed / ((reduce ? speed * 2 : speed) * 1000)) * 100),
				)
				labelNode.textContent = `${percent}%`
				fill.style.width = `${percent}%`
				if (percent >= 100) elapsed = 0
			}, 40)
		}
		return () => intervals.forEach(clearInterval)
	}
	// The complementary pair always matches, so setup reruns whenever the preference flips.
	const parts = scopeMotion(render, {
		matchMedia: { reduce: 'reducedMotion', motion: 'motion' },
	})
	return {
		update(options: LoaderOptions) {
			current = options
			parts.refresh()
		},
		dispose() {
			parts.stop()
			root.replaceChildren()
		},
	}
}
