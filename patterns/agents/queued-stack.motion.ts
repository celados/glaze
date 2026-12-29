import { resolvePx } from '@celados/glaze/springs'
import { size } from '@celados/glaze/tokens.stylex'
import { animate, type AnimationPlaybackControls } from 'motion'

// Motion for QueuedStack (queued-stack.tsx): the per-value pose a card and the
// stack frame spring between, the touch-primary and pointer-drag watchers, and
// the card height at the region's size step. CSS cannot do any of these: the
// poses are driven by the pile's state, so the values are springs on `motion`.

export const STACK_PEEK = 12
export const STACK_SCALE = 0.05
export const STACK_GAP = 8
export const STACK_MAX_PEEK = 2

/** Card height per size step: the compact step drops the card with it. */
export const QUEUE_CARD_H = 44
export const QUEUE_CARD_H_COMPACT = 38

/** Height of the collapsed pile, to reserve transcript padding with. */
export function collapsedStackHeight(count: number, cardH: number) {
	return cardH + Math.min(Math.max(count - 1, 0), STACK_MAX_PEEK) * STACK_PEEK
}

/** The card height at the step the region is themed to, read where `element` is. */
export function queueCardHeightAt(element: HTMLElement) {
	return resolvePx(element, size.control, 36) <= 28
		? QUEUE_CARD_H_COMPACT
		: QUEUE_CARD_H
}

/**
 * `motion` component semantics for one element (a framer `animate` target):
 * only a value whose target changed animates, each on its own controls.
 */
export function createPose(element: HTMLElement) {
	const last = new Map<string, number>()
	const running = new Map<string, AnimationPlaybackControls>()
	return {
		set(next: Record<string, number>, transition: object) {
			for (const [key, value] of Object.entries(next)) {
				if (last.get(key) === value) continue
				last.set(key, value)
				running.get(key)?.stop()
				running.set(key, animate(element, { [key]: value }, transition))
			}
		},
		stop() {
			for (const controls of running.values()) controls.stop()
		},
	}
}

/** The stack settling after a message lands out of sight behind the peek cap. */
export function bump(element: HTMLElement) {
	animate(
		element,
		{ y: [-7, 0] },
		{ type: 'spring', duration: 0.42, bounce: 0.5 },
	)
}

/**
 * Touch-primary detection (FF `use-touch-primary`): a coarse pointer plus touch
 * points, live on pointer-mode and media-query changes. Calls `listener` now
 * (`false` until measured, the hydration-stable default) and on every change;
 * returns the cleanup.
 */
export function watchTouchPrimary(listener: (touchPrimary: boolean) => void) {
	if (typeof window === 'undefined') return () => {}
	const controller = new AbortController()
	const { signal } = controller
	const query = window.matchMedia('(pointer: coarse)')
	const check = () => {
		const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
		listener(hasTouch && query.matches)
	}
	query.addEventListener('change', check, { signal })
	window.addEventListener('pointerdown', check, { signal })
	check()
	return () => controller.abort()
}

/** Window-level pointer tracking for a drag that began on a card. */
export function trackPointer(
	onMove: (event: PointerEvent) => void,
	onEnd: () => void,
) {
	const controller = new AbortController()
	const { signal } = controller
	window.addEventListener('pointermove', onMove, { signal })
	window.addEventListener('pointerup', onEnd, { signal })
	window.addEventListener('pointercancel', onEnd, { signal })
	return () => controller.abort()
}
