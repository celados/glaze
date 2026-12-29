// Thinking indicator (FF registry/default/thinking-indicator.tsx): the glyph is
// one path morphing circle -> infinity -> circle -> infinity -> circle, and the
// label rolls to the next word on a timer. Reduced motion drops both: a static
// infinity glyph and the first word carry the same meaning.
//
// Framework-neutral: two attachments, one per element, so the glyph can come
// and go with `showIcon` without touching the words. Public as
// `@celados/glaze/motion/thinking-indicator`.

import { animate, easeInOut, type AnimationPlaybackControls } from 'motion'

import { applyLayerStyle, type LayerStyle } from './layer'
import { prefersReducedMotion } from './springs'

// All three shapes share the same commands (a move, 4 curves, a close), so the
// morph interpolates point for point. circleA and circleB trace the same circle
// in opposite directions: each pass through the infinity sign keeps flowing the
// same way instead of unwinding.
/** The glyph path's `d` at rest: render it so the server markup matches. */
export const thinkingCircleA =
	'M 12 8 C 14.21 8 16 9.79 16 12 C 16 14.21 14.21 16 12 16 C 9.79 16 8 14.21 8 12 C 8 9.79 9.79 8 12 8 Z'
const thinkingInfinity =
	'M 12 12 C 14 8.5 19 8.5 19 12 C 19 15.5 14 15.5 12 12 C 10 8.5 5 8.5 5 12 C 5 15.5 10 15.5 12 12 Z'
const circleB =
	'M 12 16 C 14.21 16 16 14.21 16 12 C 16 9.79 14.21 8 12 8 C 9.79 8 8 9.79 8 12 C 8 14.21 9.79 16 12 16 Z'

const NUMBER = /-?\d+(?:\.\d+)?/g
const shapes = [
	thinkingCircleA,
	thinkingInfinity,
	circleB,
	thinkingInfinity,
	thinkingCircleA,
]
const frames = shapes.map((shape) => shape.match(NUMBER)!.map(Number))
const template = thinkingCircleA.split(NUMBER)

/** The path at `progress` in [0, 4]: one eased segment per shape change. */
function pathAt(progress: number) {
	const segment = Math.min(3, Math.floor(progress))
	const t = easeInOut(progress - segment)
	const from = frames[segment]!
	const to = frames[segment + 1]!
	let d = template[0]!
	for (let i = 0; i < from.length; i++)
		d += from[i]! + (to[i]! - from[i]!) * t + template[i + 1]!
	return d
}

function watchReducedMotion(onChange: (reduced: boolean) => void) {
	if (typeof matchMedia === 'undefined') return () => {}
	const query = matchMedia('(prefers-reduced-motion: reduce)')
	const listener = () => onChange(query.matches)
	query.addEventListener('change', listener)
	return () => query.removeEventListener('change', listener)
}

/**
 * The morphing glyph: 4 equal quarters over 6s, easeInOut each, forever.
 *
 * Requires the `<path>` of a 24-unit `<svg>`, rendered with
 * `d={thinkingCircleA}`. Writes the path's `d` attribute every frame; reduced
 * motion leaves the static infinity sign. Returns the cleanup.
 */
export function attachThinkingGlyph(path: SVGPathElement) {
	let controls: AnimationPlaybackControls | undefined
	const run = (reduced: boolean) => {
		controls?.stop()
		controls = undefined
		if (reduced) {
			path.setAttribute('d', thinkingInfinity)
			return
		}
		controls = animate(0, 4, {
			duration: 6,
			ease: 'linear',
			repeat: Infinity,
			onUpdate: (progress) => path.setAttribute('d', pathAt(progress)),
		})
	}
	run(prefersReducedMotion())
	const stopWatching = watchReducedMotion(run)
	return () => {
		stopWatching()
		controls?.stop()
	}
}

export type ThinkingWordsOptions = {
	/** The words, rolled through in order. One word stays put. */
	words: readonly string[]
	/** Milliseconds between words. Default 4000. */
	interval?: number
	/**
	 * Each word span's look, `{ class, style }`
	 * (`thinkingIndicatorStyle().word()`).
	 */
	word: LayerStyle
}

// The exit (0.16s) is quicker than the entrance (0.24s): the old word clears
// before the new one lands.
const EASE = [0.4, 0, 0.2, 1] as const

/**
 * The cycling label.
 *
 * Requires `stage`, an empty grid cell (`thinkingIndicatorStyle().stage()`)
 * inside the words box: the attachment owns its children. Writes one `<span
 * {...word}>` per word into it, so a leaving and an arriving word overlap, and
 * animates their `transform` and `opacity`. The first word is there on mount;
 * reduced motion keeps it. Options are read at attach: re-attach to change the
 * words or the interval. Returns the cleanup, which empties the stage.
 */
export function attachThinkingWords(
	stage: HTMLElement,
	options: ThinkingWordsOptions,
) {
	const { words, word: look } = options
	const interval = options.interval ?? 4000
	let index = 0
	let current: HTMLElement | null = null
	let timer: number | undefined
	let reduced = prefersReducedMotion()
	const running = new Set<AnimationPlaybackControls>()

	const word = () => words[index % words.length] ?? ''
	const make = () => {
		const element = document.createElement('span')
		applyLayerStyle(element, look)
		element.textContent = word()
		stage.appendChild(element)
		return element
	}
	const leave = (element: HTMLElement) => {
		const controls = animate(
			element,
			{ y: '-80%', opacity: 0 },
			{ duration: 0.16, ease: EASE },
		)
		running.add(controls)
		void controls.finished.then(() => {
			running.delete(controls)
			element.remove()
		})
	}
	const next = () => {
		index = (index + 1) % words.length
		const previous = current
		current = make()
		if (previous) leave(previous)
		const controls = animate(
			current,
			{ y: ['80%', '0%'], opacity: [0, 1] },
			{ duration: 0.24, ease: EASE },
		)
		running.add(controls)
		void controls.finished.then(() => running.delete(controls))
	}
	const clear = () => {
		for (const controls of running) controls.stop()
		running.clear()
		stage.replaceChildren()
		current = null
	}
	const reset = () => {
		clear()
		index = 0
		current = make()
	}
	const restart = () => {
		window.clearInterval(timer)
		timer = undefined
		if (reduced || words.length < 2) return
		timer = window.setInterval(next, Math.max(1, interval))
	}

	reset()
	restart()
	const stopWatching = watchReducedMotion((value) => {
		reduced = value
		if (reduced && index !== 0) reset()
		restart()
	})

	return () => {
		stopWatching()
		window.clearInterval(timer)
		clear()
	}
}
