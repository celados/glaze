// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/entrance/reveal-arm.tsx at 9bdabac.
import { createEffect, createSignal, onCleanup, onSettled } from 'solid-js'

import { alignEntranceStart } from '../../motion/chart/entrance-origin'
import { clearAttribute, raiseAttribute } from '../../motion/chart/host-write'

/** CSS entrances that start with the release, aligned from the effect that releases it (see entrance-origin.ts).
 * The series markers' fade (SeriesPointMarker) is WAAPI, mounted by the reveal (frame origin). */
const READY_ATTR = 'data-gc-ready'

const REVEAL_ORIGINS = {
	'gc-mk-in': 'frame',
	'gc-wipe-o': 'frame',
	'gc-wipe-i': 'frame',
} as const

/** Entrances that start at the reveal timer's flip (bklit isLoaded): the background fade, the terminal marker's opacity (WAAPI) and scale (JS: its last write lands ~5 ms after the WAAPI end, measured on projection, so no extra frame step). */
const READY_ORIGINS = {
	'gc-bg-in': 'frame',
	'gc-terminal-fade': 'frame',
	'gc-terminal-grow': 'frame',
} as const

const EVT_ORIGINS = { 'gc-evt-in': 'motion', 'gc-evt-fade': 'frame' } as const

/** Arms the reveal (`onArm`) one task after the mount: bklit's mount effect moves "ready" to "revealing", which mounts the ChartRevealClip motion.rect whose
 * effect starts the tween (the migration's two passive-effect commits). `onArm` opens the native wipe (and starts the composed bar grow) on that trigger. */
export function armReveal(
	host: () => HTMLElement | undefined,
	onArm?: () => void,
): void {
	onSettled(() => {
		const el = host()
		// bklit's MarkerGroup entrance is created by the mount effect (the first commit), not by the reveal.
		if (el) alignEntranceStart(el, EVT_ORIGINS)
		const timer = setTimeout(() => {
			onArm?.()
			const current = host()
			if (current) alignEntranceStart(current, REVEAL_ORIGINS)
		}, 0)
		return () => clearTimeout(timer)
	})
}

/** `arm` starts the timer; `ready` mirrors the flip (false until the gate flips, false again while it re-arms). */
interface ReadyGate {
	readonly arm: () => void
	readonly ready: () => boolean
}

/** bklit `canInteract = isLoaded` flips when chartPhase becomes "revealing" (use-chart-phase-orchestrator.ts:155-170): at once when animationDuration <= 0 (:158-162), else after setTimeout (:164-169).
 * The timer starts at `arm`, sets `data-gc-ready` (`readyGateCss`: pointer-events none until then), restarts on a new animationDuration once armed. */
export function createReadyGate(
	host: () => HTMLElement | undefined,
	animationDuration: () => number,
	options: {
		readonly onReady?: () => void
		readonly resetKey?: () => string
	} = {},
): ReadyGate {
	let timer: ReturnType<typeof setTimeout> | undefined
	let armed = false
	let latestDuration = 0
	const [ready, setReady] = createSignal(false)
	const start = (duration: number): void => {
		const el = host()
		clearTimeout(timer)
		clearAttribute(el, READY_ATTR)
		setReady(false)
		const flip = (): void => {
			raiseAttribute(el, READY_ATTR)
			setReady(true)
			options.onReady?.()
		}
		if (duration <= 0) {
			flip()
			return
		}
		// Reproduces bklit's reveal timer, setTimeout(animationDuration): use-chart-phase-orchestrator.ts:164-169.
		timer = setTimeout(() => {
			flip()
			// The Background fade (background.tsx:119-125,208) and the terminal marker start with isLoaded, the same moment.
			if (el) alignEntranceStart(el, READY_ORIGINS)
		}, duration)
	}
	createEffect(
		() => ({
			duration: animationDuration(),
			key: options.resetKey ? options.resetKey() : '',
		}),
		(next, previous) => {
			latestDuration = next.duration
			if (
				armed &&
				previous !== undefined &&
				(next.duration !== previous.duration || next.key !== previous.key)
			) {
				start(next.duration)
			}
		},
	)
	onCleanup(() => {
		clearTimeout(timer)
		clearAttribute(host(), READY_ATTR)
	})
	return {
		arm: () => {
			armed = true
			start(latestDuration)
		},
		ready,
	}
}
