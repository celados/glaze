// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/entrance/entrance-align.tsx at 9bdabac.
import { onSettled } from 'solid-js'

import type { EntranceOrigin } from '../../motion/chart/entrance-origin'

import { alignEntranceStart } from '../../motion/chart/entrance-origin'

/** The clock of the commit that mounts an entrance: a shared box a layer of the same chart reads (the ring's progress layer takes it as its creation clock). */
export interface RenderStart {
	current: number | null
}

/** Re-stamps the CSS entrance animations under `host()` to motion's origins once the entrance DOM is committed (`alignEntranceStart`), with motion's `createdAt` taken when this is called:
 * the start of the work that mounts the entrance, before the renderer builds its DOM (sampling after it would delay the origin; the migration read the start of the render before the mounting commit).
 * Call it in the gate that mounts the chart, before the chart is created. `renderStart` is stamped with the same clock. */
export function alignEntrance(
	host: () => HTMLElement | undefined,
	origins: Readonly<Record<string, EntranceOrigin>>,
	renderStart?: RenderStart | 'frame',
	resolveOnFrame?: boolean,
): void {
	let start: number | 'frame' = 'frame'
	if (renderStart !== 'frame') {
		start = performance.now()
		if (renderStart) renderStart.current = start
	}
	onSettled(() => {
		return alignEntranceStart(
			() => host() ?? null,
			origins,
			start,
			resolveOnFrame,
		)
	})
}
