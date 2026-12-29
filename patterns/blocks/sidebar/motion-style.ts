// Motion-component semantics for plain DOM elements (framer-motion's
// `<motion.div initial={false} animate={...} transition={...}>`).
//
// - The first `set` writes every target without animating (`initial={false}`).
// - Later calls animate only the keys whose target changed, so an unchanged
//   target keeps its in-flight spring instead of restarting it.
// - Values go through Motion's element animation, the same path a motion
//   component takes: CSS variables in color targets are resolved at the
//   animation start, unanimatable pairs (e.g. two different color-mix()
//   structures) switch instantly, and reduced motion drops positional keys.
//
// Framework-neutral: callers own when targets change.

import { animate, type AnimationPlaybackControls } from 'motion'

type Target = Record<string, string | number>
type Transition = Record<string, unknown>

const unitless = new Set(['opacity', 'zIndex'])

function write(element: HTMLElement, key: string, value: string | number) {
	const css =
		typeof value === 'number' && !unitless.has(key)
			? `${value}px`
			: String(value)
	;(element.style as unknown as Record<string, string>)[key] = css
}

export function createMotionStyle(element: HTMLElement) {
	const targets = new Map<string, string | number>()
	const running = new Map<string, AnimationPlaybackControls>()
	let seeded = false

	return {
		set(next: Target, transition: Transition) {
			if (!seeded) {
				seeded = true
				for (const [key, value] of Object.entries(next)) {
					targets.set(key, value)
					write(element, key, value)
				}
				// Seed Motion's per-element values with the exact target strings, as
				// a motion component's initial={false} does, so the next animation
				// starts from the written value rather than a computed-style read.
				running.set('*', animate(element, next, { duration: 0 }))
				return
			}
			for (const [key, value] of Object.entries(next)) {
				if (targets.get(key) === value) continue
				targets.set(key, value)
				// One animation per value: retargeting one key never stops another.
				running.get(key)?.stop()
				running.set(key, animate(element, { [key]: value }, transition))
			}
		},
		stop() {
			for (const controls of running.values()) controls.stop()
			running.clear()
		},
	}
}

export type MotionStyle = ReturnType<typeof createMotionStyle>
