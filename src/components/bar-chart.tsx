// bklit's BarChart (ported from bklit-tanstack-charts, MIT, migrated/charts/bar-chart.tsx at 9bdabac) with its children as data props.
import { createMemo } from 'solid-js'

import type { BarChartProps } from '../charts/bar'

import { BarShell, barTable } from '../charts/bar'

export type {
	BarChartProps,
	BarColumnTrackProps,
	BarDepthBackProps,
	BarDepthFrontProps,
	BarDepthProps,
	BarDepthProviderProps,
	BarDepthSegment,
	BarGradientStop,
	BarLayerProps,
	BarLineCap,
	BarOrientation,
	BarProps,
	BarPulseProps,
	BarSquaresProps,
	BarTooltipProps,
	BarXAxisProps,
	BarYAxisProps,
} from '../charts/bar'

/**
 * Bar chart over categories, grouped or stacked, vertical or horizontal.
 * Bars grow in with a stagger; hover and keyboard focus pick a category and show the tooltip.
 * Layers (`bars`, `barSquares`, `columnTrack`, `depth`, `grid`, `xAxis`, `yAxis`, `tooltip`) are data props.
 */
export function BarChart(props: BarChartProps) {
	const table = createMemo(() => barTable(props))
	return <BarShell {...props} table={table()} />
}

export type {
	Band,
	BandStroke,
	Weekends,
	Deadline,
	TrendLine,
	GuidePattern,
} from '../charts/cartesian'
export type { ChartGuideProps } from '../charts/cartesian'
