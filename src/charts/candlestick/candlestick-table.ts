// Data props -> ChildTable for CandlestickChart.
import type { TooltipBoxMotionProps } from '../../motion/chart/tooltip/box-motion'
import type { GridGuideProps } from '../cartesian/grid-guides'
import type { ReferenceAreaProps } from '../cartesian/layer-types'
import type { ChildTable } from '../table'
import type { BklitTooltipCarrier } from '../tooltip/tooltip-body'
import type { XAxisConfig, YAxisConfig } from '../types'
import type { CandlestickProps } from './carrier'
import type { Candle } from './definition'

import { tableOf } from '../table'

export interface CandlestickTooltipProps
	extends TooltipBoxMotionProps, BklitTooltipCarrier {
	readonly showDatePill?: boolean
	readonly showCrosshair?: boolean
	readonly showDots?: boolean
	readonly dotSize?: number
	readonly dotStrokeWidth?: number
	readonly indicatorColor?: string | ((point: Candle) => string)
	readonly indicatorDasharray?: string
	readonly dotColor?:
		| string
		| ((point: Candle, line: { dataKey: string }) => string)
}

export interface CandlestickLayerProps {
	/** Candle appearance and hover-dim options. Defaults to `{}` when omitted. */
	readonly candlestick?: CandlestickProps | boolean
	/** Grid lines behind the candles. `true` draws bklit's default grid. */
	readonly grid?: GridGuideProps | boolean
	/** Time x-axis tick labels. `true` draws the default axis. */
	readonly xAxis?: XAxisConfig | boolean
	/** Price y-axis tick labels. `true` draws the default axis. */
	readonly yAxis?: YAxisConfig | boolean
	/** Crosshair, close dot, date pill and floating tooltip box. `true` uses the defaults. */
	readonly tooltip?: CandlestickTooltipProps | boolean
	/** Horizontal/vertical reference bands across the price plot. */
	readonly referenceAreas?: readonly ReferenceAreaProps[]
}

const one = <T extends object>(value: T | boolean | undefined): T | undefined =>
	value === true
		? ({} as T)
		: value === false || value === undefined
			? undefined
			: value

export function candlestickTable(layers: CandlestickLayerProps): ChildTable {
	const areas = layers.referenceAreas ?? []
	return tableOf([
		['grid', one(layers.grid)],
		...areas
			.filter((a) => a.layer !== 'above')
			.map((a) => ['referenceArea', a] as const),
		['candlestick', one(layers.candlestick ?? true)],
		...areas
			.filter((a) => a.layer === 'above')
			.map((a) => ['referenceArea', a] as const),
		['xAxis', one(layers.xAxis)],
		['yAxis', one(layers.yAxis)],
		['tooltip', one(layers.tooltip)],
	])
}
