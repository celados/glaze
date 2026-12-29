// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/intro.ts at 9bdabac.
import { createEffect, createMemo, createSignal, untrack } from 'solid-js'

import type { EntranceOrigin } from '../../motion/chart/entrance-origin'
import type { RenderStart } from '../entrance/entrance-align'
import type { ArcDatum } from './arcs'

import { buildEnterDelays } from './arcs'
import { LABEL_START_RATIO } from './labels'

const SWEEP_MS = 1100
const SECONDS_TO_MS = 1000

// bklit's sector grow, sector path and label fade are all motion values (JS-driven), so the CSS ones take motion's `motion` origin.
export const SUNBURST_ENTRANCE_ORIGINS = {
	'bk-sb-grow': 'motion',
	'bk-sb-label-in': 'motion',
} satisfies Readonly<Record<string, EntranceOrigin>>

/** Only the sweep duration in seconds (bklit `Transition.duration`) is read. */
export const sweepMsOf = (duration: number | undefined): number =>
	duration === undefined ? SWEEP_MS : duration * SECONDS_TO_MS

interface SunburstIntro {
	/** True once the entrance has played; the host drops its intro attribute and vars. */
	readonly settled: () => boolean
	/** Read lazily by the motion callback so the end of the entrance does not rebuild the definition (a rebuild re-runs an 850ms no-op update tween). */
	readonly introRef: { readonly current: boolean }
	/** Clock (performance.now) where this play's render began; the sector layer and the entrance CSS run their schedules from it. */
	readonly introAtRef: RenderStart
	/** Host CSS vars the label fade and the sector grow read (chart.css) while `data-bk-intro` gates them. */
	readonly hostVars: () => Readonly<Record<string, string>>
}

export const useSunburstIntro = (
	arcs: () => readonly ArcDatum[],
	enterStaggerScale: () => number,
	sweepMs: () => number,
	playKey: () => number,
): SunburstIntro => {
	const [settledKey, setSettledKey] = createSignal<number | null>(null)
	const enterDelays = createMemo(() =>
		buildEnterDelays(arcs(), enterStaggerScale()),
	)
	const labelDelayMs = createMemo(
		() => enterDelays().maxDelay + sweepMs() * LABEL_START_RATIO,
	)
	const settled = createMemo(() => settledKey() === playKey())
	const introRef = {
		get current() {
			return !untrack(settled)
		},
	}
	const introAtRef: RenderStart = { current: performance.now() }
	const introMs = createMemo(
		() => enterDelays().maxDelay + sweepMs() + sweepMs() * LABEL_START_RATIO,
	)
	createEffect(
		() => ({ ms: introMs(), pk: playKey() }),
		({ ms, pk }) => {
			// No bklit timer: bklit flips each segment at delay+duration (useEnterComplete, use-enter-complete.ts:11-26); the labels end at maxDelay + 0.85*sweep + sweep (sunburst-labels.tsx:51-53).
			const settle = setTimeout(() => {
				setSettledKey(pk)
			}, ms)
			return (): void => {
				clearTimeout(settle)
			}
		},
	)
	const hostVars = createMemo((): Readonly<Record<string, string>> =>
		settled()
			? {}
			: {
					'--gc-sb-label-delay': `${labelDelayMs()}ms`,
					'--gc-sb-label-dur': `${sweepMs()}ms`,
				},
	)
	return {
		hostVars,
		introAtRef,
		introRef,
		settled,
	}
}
