// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/context.ts at 9bdabac.
import type { ArcDatum } from './arcs'

/** Hover lives outside Solid signals for the root shell, so the chart never rebuilds its definition on hover:
 * hint leaves subscribe, and the root mirrors it onto the DOM imperatively (label visibility and hover push). */
export interface SunburstHoverStore {
	readonly getIndex: () => number | null
	/** Commits a new hovered index and notifies subscribers (no-op if unchanged). */
	readonly commit: (index: number | null) => void
	readonly subscribe: (listener: () => void) => () => void
	/** Latest arcs, written by the root. */
	readonly arcs: { current: readonly ArcDatum[] }
	/** Latest hover request handler (controlled: parent callback; uncontrolled: commit), written by the root. */
	readonly request: { current: (index: number | null) => void }
}

export const createSunburstHoverStore = (): SunburstHoverStore => {
	let index: number | null = null
	const listeners = new Set<() => void>()
	return {
		arcs: { current: [] },
		commit: (next) => {
			if (next === index) {
				return
			}
			index = next
			for (const listener of listeners) {
				listener()
			}
		},
		getIndex: () => index,
		request: { current: () => undefined },
		subscribe: (listener) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
	}
}
