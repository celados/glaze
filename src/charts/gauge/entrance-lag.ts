// Ported from bklit-tanstack-charts (MIT) migrated/charts/gauge/entrance-lag.tsx at 9bdabac.
import { onSettled } from 'solid-js'

import { resolveEntranceOrigins } from '../../motion/chart/entrance-origin'
import { writeVar } from '../../motion/chart/host-write'

const MAX_WAIT_FRAMES = 30

/** Backdates every notch's CSS entrance to motion's frame clock (`resolveEntranceOrigins`) with one `--gc-gn-lag` var, no per-animation restamp:
 * the lag is the real start of one notch animation minus the clock, so each delay lands where `alignEntranceStart` would have put it.
 * `renderStart` is motion's creation clock: `performance.now()` at the start of the work that mounts the chart. */
export function alignEntranceLag(
	host: () => HTMLElement | undefined,
	renderStart: number | 'frame',
): void {
	onSettled(() => {
		let id = 0
		const cancelOrigins = resolveEntranceOrigins(renderStart, (clocks) => {
			let waited = 0
			// An animation's startTime is null until the first frame after its style recalc, so it is polled by frame.
			const poll = (): void => {
				const el = host()
				const start = el
					?.querySelector('path, rect')
					?.getAnimations()[0]?.startTime
				if (el !== undefined && typeof start === 'number') {
					writeVar(el, '--gc-gn-lag', `${start - clocks.frame}ms`)
				} else if (waited < MAX_WAIT_FRAMES) {
					waited += 1
					id = requestAnimationFrame(poll)
				}
			}
			id = requestAnimationFrame(poll)
		})
		return () => {
			cancelOrigins()
			cancelAnimationFrame(id)
		}
	})
}
