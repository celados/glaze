// bklit's PieChart (ported from bklit-tanstack-charts, MIT, migrated/charts/pie-chart.tsx at 9bdabac) with its `PieSlice`, `PieCenter` and defs children as data props.
import { createMemo } from 'solid-js'

import type { PieChartProps } from '../charts/pie'

import { PieShell, pieTable } from '../charts/pie'

export { DEFAULT_HOVER_OFFSET } from '../charts/pie'
export type {
	PieCenterProps,
	PieCenterRenderProps,
	PieChartProps,
	PieData,
	PieSliceHoverEffect,
	PieSliceProps,
} from '../charts/pie'

/**
 * Pie or donut chart. `slices` configures single slices, `center` (donut only) shows the total in the hole.
 * Hovering or keyboard-focusing a slice pops it out, dims the others and shows that slice's label and value in the centre instead of a tooltip.
 * The pie is drawn on the client after mount; on the server it renders an empty, correctly sized shell.
 */
export function PieChart(props: PieChartProps) {
	const table = createMemo(() => pieTable(props))
	return <PieShell {...props} table={table()} />
}
