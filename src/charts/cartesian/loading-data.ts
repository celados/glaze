// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/loading-data.ts at 9bdabac.
import { createMemo } from 'solid-js'

import type { ResolvedSeries, Row } from './series'

import {
	generateChartSkeletonData,
	generateChartSkeletonFromTarget,
} from '../loading/skeleton-data'

/** bklit time-series-chart-shell.tsx:228-234: while loading the first series is replaced by skeleton rows (the others keep their data, so the y domain spans them all). */
export function createSkeletonData(
	chartLoading: () => boolean,
	targetData: () => readonly Row[],
	series: () => readonly ResolvedSeries[],
): () => readonly Row[] {
	const skeletonKey = createMemo(
		() => series().find((s) => s.kind !== 'pattern')?.dataKey,
	)
	return createMemo(() => {
		const target = targetData()
		if (!chartLoading()) return target
		const key = skeletonKey()
		return target.length === 0
			? generateChartSkeletonData({ dataKey: key })
			: generateChartSkeletonFromTarget(target, key ?? 'value')
	})
}
