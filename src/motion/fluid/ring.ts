// The shared focus ring of a fluid list (FF checkbox-group / radio-group /
// tabs): one border drawn 2px outside the focused row's rect that springs
// between rows on the `fast` tier. FF mounts it with `initial={false}`, moves
// it with left/top/width/height and unmounts it through AnimatePresence
// (opacity out over the `fast` exit tween). A ring that returns before its
// exit finished is the same element and fades back in from where it is.

import { animate, type AnimationPlaybackControls } from 'motion'

import type { ItemRect } from './fluid-hover-controller'

import { applyLayerStyle, type LayerStyle } from './layer'
import { resolveExit, resolveSpring } from './springs'

const RING_OUTSET = 2

type RingLayerOptions = {
	/** Pixels the layer sits outside the row's rect on every side (the ring's 2). */
	outset?: number
	/**
	 * A fresh layer starts invisible and fades in over 0.08s (FF `initial={{
	 * opacity: 0 }}`), instead of appearing at once (`initial={false}`).
	 */
	fadeIn?: boolean
}

export function createRingLayer(
	container: HTMLElement,
	look: LayerStyle,
	options: RingLayerOptions = {},
) {
	const outset = options.outset ?? RING_OUTSET
	let element: HTMLElement | null = null
	let target: ItemRect | null = null
	let animation: AnimationPlaybackControls | undefined
	let exiting: AnimationPlaybackControls | undefined

	const frame = (rect: ItemRect) => ({
		left: rect.left - outset,
		top: rect.top - outset,
		width: rect.width + outset * 2,
		height: rect.height + outset * 2,
	})
	const write = (el: HTMLElement, rect: ItemRect) => {
		const f = frame(rect)
		el.style.left = `${f.left}px`
		el.style.top = `${f.top}px`
		el.style.width = `${f.width}px`
		el.style.height = `${f.height}px`
	}

	return {
		/**
		 * `snap`: the rows moved under the ring (a reflow), not the focus: no
		 * travel.
		 */
		update(rect: ItemRect | null, move: { snap?: boolean } = {}) {
			if (!rect) {
				if (!element || exiting) return
				const leaving = element
				animation?.stop()
				exiting = animate(
					leaving,
					{ opacity: 0 },
					resolveExit(container, 'fast'),
				)
				const mine = exiting
				void mine.finished.then(() => {
					if (exiting !== mine || element !== leaving) return
					leaving.remove()
					element = null
					target = null
					exiting = undefined
				})
				return
			}
			if (!element) {
				element = document.createElement('div')
				applyLayerStyle(element, look)
				element.setAttribute('aria-hidden', 'true')
				element.setAttribute('data-fluid-layer', '')
				element.setAttribute('data-fluid-ring', '')
				// Before the rows, after the layers already there, like FF's markup.
				const anchor = container.querySelector(
					':scope > :not([data-fluid-layer])',
				)
				container.insertBefore(element, anchor)
				write(element, rect)
				target = rect
				if (options.fadeIn) {
					element.style.opacity = '0'
					animation = animate(element, { opacity: [0, 1] }, { duration: 0.08 })
				}
				return
			}
			const resurrected = exiting !== undefined
			exiting?.stop()
			exiting = undefined
			const next = frame(rect)
			const previous = target ? frame(target) : null
			const changed = (Object.keys(next) as (keyof typeof next)[]).filter(
				(key) => resurrected || !previous || previous[key] !== next[key],
			)
			target = rect
			const transition = move.snap
				? { duration: 0 }
				: {
						...resolveSpring(container, 'fast'),
						opacity: { duration: 0.08 },
					}
			const values: Record<string, number> = Object.fromEntries(
				changed.map((key) => [key, next[key]]),
			)
			if (resurrected) values.opacity = 1
			if (Object.keys(values).length)
				animation = animate(element, values, transition)
		},
		destroy() {
			animation?.stop()
			exiting?.stop()
			element?.remove()
			element = null
			target = null
			exiting = undefined
		},
	}
}
