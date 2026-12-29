// bklit's RingChart (ported from bklit-tanstack-charts, MIT, migrated/charts/ring-chart.tsx at 9bdabac) with its `Ring` and `RingCenter` children as data props.
import { createMemo } from 'solid-js'

import type { RingChartProps } from '../charts/ring'

import { RingShell, ringTable } from '../charts/ring'

export type {
	RingCenterProps,
	RingCenterRenderProps,
	RingChartProps,
	RingData,
	RingLineCap,
	RingProps,
} from '../charts/ring'

/**
 * Concentric progress rings, one per data item, each filled to `value / maxValue` on a track. `rings` configures single rings and `center` shows the total.
 * Hovering or keyboard-focusing a ring emphasises it, dims the others and shows its label and value in the centre instead of a tooltip.
 * The rings are drawn on the client after mount; on the server the chart renders an empty, correctly sized shell. If the rings do not fit in `size`, they scale down to fit.
 */
export function RingChart(props: RingChartProps) {
	const table = createMemo(() => ringTable(props))
	return <RingShell {...props} table={table()} />
}
