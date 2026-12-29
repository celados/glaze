// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/size/parent-size-arm.tsx at 9bdabac.
// bklit's ParentSize chain (@visx/responsive 4.0.1-alpha.0 useParentSize.js:37-63: observer -> rAF -> debounce, `leading: true`) for pie, ring, heatmap and live-line; the sankey entrance hold; the reveal clock.
// `useRevealClock` is ported with the first chart that needs it.
import { createSignal, onSettled } from 'solid-js'

import { clearAttribute, raiseAttribute } from '../../motion/chart/host-write'

const FALLBACK_WIDTH_PX = 640

// bklit mounts pie, ring, heatmap and live-line under `<ParentSize>` (leading first call, no debounce on it): e.g. heatmap/heatmap-chart.tsx:685.
/** First ResizeObserver delivery for `host`, then one frame, then `onSize(width)`. Returns the cleanup. */
export const observeParentSize = (
	host: HTMLElement,
	onSize: (width: number) => void,
): (() => void) => {
	let frame = 0
	const observer = new ResizeObserver((entries) => {
		const width = entries.at(-1)?.contentRect.width ?? 0
		observer.disconnect()
		// The frame hop of visx ParentSize: its ResizeObserver callback commits through rAF (useParentSize.js:44-58).
		frame = requestAnimationFrame(() => {
			onSize(width)
		})
	})
	observer.observe(host)
	return () => {
		cancelAnimationFrame(frame)
		observer.disconnect()
	}
}

const afterFrames = (frames: number, run: () => void): (() => void) => {
	let id = 0
	// One rAF per hop of the mount chain bklit's ParentSize makes (useParentSize.js:44-58); no tuned ms value.
	const step = (left: number): void => {
		id = requestAnimationFrame(() => {
			if (left > 1) {
				step(left - 1)
			} else {
				run()
			}
		})
	}
	step(frames)
	return () => {
		cancelAnimationFrame(id)
	}
}

/** Removes a hold attribute two frames after mount (default), releasing CSS animations paused at their first keyframe (one inserted mid-frame would start partway through its spring).
 * The host renders the attribute as a constant prop, re-asserted on mount so a remounted arm holds again. */
export function armHold(
	host: () => HTMLElement | undefined,
	attribute: string,
	frames = 2,
): void {
	onSettled(() => {
		const el = host()
		if (el) raiseAttribute(el, attribute)
		return afterFrames(frames, () => {
			clearAttribute(host(), attribute)
		})
	})
}

/** Host width on bklit's ParentSize chain (live-line: first ResizeObserver delivery, then one frame; null until then). Later widths come from the renderer's scene. */
export const useParentSizeWidth = (
	host: () => HTMLElement | undefined,
): (() => number | null) => {
	const [width, setWidth] = createSignal<number | null>(null)
	onSettled(() => {
		const el = host()
		if (el === undefined) {
			return undefined
		}
		return observeParentSize(el, (measured) => {
			setWidth(measured > 0 ? measured : FALLBACK_WIDTH_PX)
		})
	})
	return width
}

/** Clock of bklit's reveal timer: its `setTimeout(animationDuration)` starts in the mount effect, before the svg mounts, so the swap lands at `mountedAt + duration` on the page clock.
 * `mountedAt` is stamped in the render that mounts the svg (heatmap: the ready render of `useFluidWidth`), where bklit's mount effect runs. */
export interface RevealClock {
	mountedAt: number | null
}

/** Where the reveal-end swap falls on an enter's own clock (ms after `enterAt`): `duration` minus how late the enter began after the timer. */
export const revealEndFromEnter = (
	clock: RevealClock,
	enterAt: number | null,
	duration: number,
): number =>
	clock.mountedAt === null || enterAt === null
		? duration
		: duration - (enterAt - clock.mountedAt)
