// FF InputCopy's glyph swap (registry/default/input-copy.tsx, a crossfade on
// spring.fast): the leaving state shrinks out to 0.8 while the arriving one
// grows in over the same spot (from 0.6 for a result, 0.8 for the copy glyph)
// and a result's stroke draws itself (pathLength 0 → 1 over 0.08s, ease-out).
//
// Solid renders only the current state; the outgoing one is an inert snapshot
// of it, laid over the action until its exit ends, so the live slot is never
// duplicated and the row never changes size.

import {
	prefersReducedMotion,
	resolveExit,
	resolveSpring,
} from '@celados/glaze/springs'
import { animate, type AnimationPlaybackControls } from 'motion'

/** What the arriving state does as it appears. */
export type CopySwapEnter = {
	/** Scale it grows in from: 0.6 for a result, 0.8 for the copy glyph. */
	from: number
	/** Draw its stroke (a check or ×, one `<path pathLength="1">`). */
	draw: boolean
}

export type CopySwap = {
	/** The action's content was replaced: play the swap onto the new state. */
	swap: (enter: CopySwapEnter) => void
	destroy: () => void
}

const PAINT = ['opacity', 'transform', 'stroke-dashoffset'] as const

/**
 * The action span (`action`): its only element child is the current state,
 * which Solid replaces on every change of status (and of copy count, so a
 * repeated result plays again).
 */
export function attachCopySwap(action: HTMLElement): CopySwap {
	const running = new Set<AnimationPlaybackControls>()
	const exits = new Set<HTMLElement>()
	const snapshot = () => {
		const current = action.firstElementChild as HTMLElement | null
		if (!current) return null
		const clone = current.cloneNode(true) as HTMLElement
		clone.removeAttribute('id')
		clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
		clone.querySelectorAll<SVGElement>('*').forEach((node) => {
			for (const name of PAINT) node.style.removeProperty(name)
		})
		for (const name of PAINT) clone.style.removeProperty(name)
		clone.inert = true
		clone.setAttribute('aria-hidden', 'true')
		return clone
	}
	let previous = snapshot()
	const stop = () => {
		running.forEach((controls) => controls.stop())
		running.clear()
		exits.forEach((node) => node.remove())
		exits.clear()
	}
	const track = (controls: AnimationPlaybackControls) => {
		running.add(controls)
		void controls.finished.then(() => running.delete(controls))
		return controls
	}
	return {
		swap(enter) {
			stop()
			const current = action.firstElementChild as HTMLElement | null
			const leaving = previous
			previous = snapshot()
			if (!current) return
			const path = enter.draw ? current.querySelector('path') : null
			const settle = () => {
				for (const name of PAINT) current.style.removeProperty(name)
				path?.style.removeProperty('stroke-dashoffset')
			}
			if (prefersReducedMotion() || !leaving) {
				settle()
				return
			}
			// The snapshot sits where the live state sits, over it, until it has left.
			leaving.style.position = 'absolute'
			leaving.style.left = `${current.offsetLeft}px`
			leaving.style.top = `${current.offsetTop}px`
			leaving.style.width = `${current.offsetWidth}px`
			leaving.style.height = `${current.offsetHeight}px`
			action.appendChild(leaving)
			exits.add(leaving)
			const exit = track(
				animate(
					leaving,
					{ opacity: 0, scale: 0.8 },
					resolveExit(action, 'fast'),
				),
			)
			void exit.finished.then(() => {
				if (!exits.has(leaving)) return
				leaving.remove()
				exits.delete(leaving)
			})
			const spring = resolveSpring(action, 'fast')
			track(
				animate(current, { opacity: [0, 1], scale: [enter.from, 1] }, spring),
			)
			if (path)
				track(
					animate(
						path,
						{ strokeDashoffset: [1, 0] },
						{ duration: spring.duration, ease: 'easeOut' },
					),
				)
		},
		destroy: stop,
	}
}
