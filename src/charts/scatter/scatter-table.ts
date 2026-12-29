// Data props -> ChildTable for ScatterChart.
import type { TooltipBoxMotionProps } from '../../motion/chart/tooltip/box-motion'
import type { GridGuideProps } from '../cartesian/grid-guides'
import type { Row } from '../cartesian/series'
import type { ChartGradientSpec } from '../gradients'
import type { ChildTable } from '../table'
import type { XAxisConfig, YAxisConfig } from '../types'

import { gradientEntries } from '../gradients'
import { tableOf } from '../table'

export interface ScatterSeriesProps {
	/** Key of the y value column in each row. */
	readonly dataKey: string
	/** Target y-axis id when plotting multiple axes. Defaults to `"left"`. */
	readonly yAxisId?: string | number
	/** Fill color of each point disc. */
	readonly fill?: string
	/** Ring stroke color around each point. */
	readonly stroke?: string
	/** Ring stroke width in px. @default 2 */
	readonly strokeWidth?: number
	/** Gap in px between the inner disc and the outer ring. @default 2 */
	readonly ringGap?: number
	/** Optional extra outline ring width in px. @default 0 */
	readonly outlineWidth?: number
	/** Color of the outer outline ring. Defaults to `stroke`. */
	readonly outlineColor?: string
	/** Radius of each point disc in px. @default 5 */
	readonly radius?: number
	/** Play the per-point entrance reveal. @default true */
	readonly animate?: boolean
	/** Dim and blur non-focused points on hover. @default true */
	readonly fadeOnHover?: boolean
	/** Opacity of dimmed points while another column is focused. @default 0.5 */
	readonly inactiveOpacity?: number
	/** Blur radius in px of dimmed points while another column is focused. @default 2 */
	readonly inactiveBlur?: number
	/** Blur radius in px during entrance fade-in. @default 2 */
	readonly enterBlur?: number
	/** Redraw the focused column's points at 1.35x scale above the dimmed layer. @default true */
	readonly showActiveHighlight?: boolean
	/** Paint points with a y-gradient color (`true` uses the default emerald stop). */
	readonly yGradient?:
		| boolean
		| { readonly from?: string; readonly to?: string }
}

export interface ScatterTooltipProps extends TooltipBoxMotionProps {
	readonly showDatePill?: boolean
	readonly showCrosshair?: boolean
	readonly showDots?: boolean
	readonly dotSize?: number
	readonly dotColor?: string | ((point: Row, line: unknown) => string)
	readonly indicatorColor?: string | ((point: Row) => string)
	readonly indicatorDasharray?: string
}

export interface ScatterLayerProps {
	/** Scatter point series, painted in order. */
	readonly series: readonly ScatterSeriesProps[]
	/** Grid lines behind the points. `true` draws bklit's default grid. */
	readonly grid?: GridGuideProps | boolean
	/** Time x-axis tick labels. `true` draws the default axis. */
	readonly xAxis?: XAxisConfig | boolean
	/** Value y-axis tick labels (one or an array for multi-axis charts). `true` draws the default axis. */
	readonly yAxis?: YAxisConfig | readonly YAxisConfig[] | boolean
	/** Crosshair, active highlight, date pill and floating tooltip box. `true` uses the defaults. */
	readonly tooltip?: ScatterTooltipProps | boolean
	/** Gradients the series reference as `url(#id)`. */
	readonly gradients?: readonly ChartGradientSpec[]
}

const one = <T extends object>(value: T | boolean | undefined): T | undefined =>
	value === true
		? ({} as T)
		: value === false || value === undefined
			? undefined
			: value

const many = <T extends object>(
	value: T | readonly T[] | boolean | undefined,
): readonly T[] => {
	if (value === true) return [{} as T]
	if (value === false || value === undefined) return []
	return Array.isArray(value) ? (value as readonly T[]) : [value as T]
}

export function scatterTable(layers: ScatterLayerProps): ChildTable {
	return tableOf([
		...gradientEntries(layers.gradients),
		['grid', one(layers.grid)],
		...layers.series.map((s) => ['scatter', s] as const),
		['xAxis', one(layers.xAxis)],
		...many(layers.yAxis).map((y) => ['yAxis', y] as const),
		['tooltip', one(layers.tooltip)],
	])
}
