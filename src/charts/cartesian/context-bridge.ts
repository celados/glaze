// Pure scale, tooltip-data and drag-selection helpers shared by cartesian-family overlay states
// (Cartesian, Composed, Scatter, Candlestick, Bar).
import type { ScaleLinear, ScaleTime } from 'd3-scale'

import type { ChildTable } from '../table'
import type { ChartSelection } from '../types'
import type {
	ChartLineConfig,
	ReferenceAreaConfig,
	TooltipData,
} from './context-types'
import type { Row } from './series'

import { scaleLinear, scaleUtc } from '../scales'
import { propsFor } from '../table'
import { DEFAULT_Y_AXIS_ID } from './series'

/** Builds a UTC time scale over `domain` mapped to `[0, innerWidth]`. */
export const timeScale = (
	domain: readonly [Date, Date],
	innerWidth: number,
): ScaleTime<number, number> =>
	scaleUtc()
		.domain([...domain])
		.range([0, Math.max(0, innerWidth)])

/** Builds a linear y scale over `domain` mapped to `[innerHeight, 0]`. */
export const valueScale = (
	domain: readonly [number, number],
	innerHeight: number,
	nice = false,
): ScaleLinear<number, number> => {
	const scale = scaleLinear()
		.domain([...domain])
		.range([Math.max(0, innerHeight), 0])
	return nice ? scale.nice() : scale
}

/** Extracts `ReferenceAreaConfig` entries from a chart's `ChildTable`. */
export function referenceAreasOf(table: ChildTable): ReferenceAreaConfig[] {
	return propsFor<{
		yAxisId?: string | number
		y1?: number
		y2?: number
		axisLabelColor?: string
	}>(table, 'referenceArea').map((r): ReferenceAreaConfig => ({
		yAxisId: String(r.yAxisId ?? DEFAULT_Y_AXIS_ID),
		y1: r.y1,
		y2: r.y2,
		axisLabelColor: r.axisLabelColor,
	}))
}

/** Builds `yScales` map from per-axis `[min, max]` domains and plot height. */
export function yScalesOf(
	domains: Readonly<Record<string, readonly [number, number]>>,
	innerHeight: number,
): Record<string, ScaleLinear<number, number>> {
	const out: Record<string, ScaleLinear<number, number>> = {}
	for (const [id, domain] of Object.entries(domains)) {
		out[id] = valueScale(domain, innerHeight)
	}
	return out
}

/** Resolves the primary (`"left"`) y scale from a `yScales` map, falling back to `[0, 100]`. */
export function primaryYScale(
	yScales: Readonly<Record<string, ScaleLinear<number, number>>>,
	innerHeight: number,
): ScaleLinear<number, number> {
	return (
		yScales[DEFAULT_Y_AXIS_ID] ??
		Object.values(yScales).at(0) ??
		valueScale([0, 100], innerHeight)
	)
}

/** Builds a `TooltipData` snapshot for a focused row index against the resolved scales and series. */
export function tooltipDataOf(input: {
	readonly index: number | null
	readonly data: readonly Row[]
	readonly lines: readonly ChartLineConfig[]
	readonly xScale: ScaleTime<number, number>
	readonly yScales: Readonly<Record<string, ScaleLinear<number, number>>>
	readonly yScale: ScaleLinear<number, number>
	readonly xAccessor: (row: Row) => Date
	readonly xAt?: (row: Row, index: number) => number
}): TooltipData | null {
	const { index, data, lines, xScale, yScales, yScale, xAccessor, xAt } = input
	if (index === null || index < 0 || index >= data.length) {
		return null
	}
	const point = data[index]
	if (!point) return null
	const yPositions: Record<string, number> = {}
	for (const line of lines) {
		const value = point[line.dataKey]
		if (typeof value === 'number') {
			const scale = yScales[String(line.yAxisId ?? DEFAULT_Y_AXIS_ID)] ?? yScale
			yPositions[line.dataKey] = scale(value)
		}
	}
	return {
		point,
		index,
		x: xAt ? xAt(point, index) : xScale(xAccessor(point)),
		yPositions,
	}
}

/** Finds the nearest row index to a plot-space x pixel coordinate. */
function nearestRowIndex(
	x: number,
	data: readonly Row[],
	xScale: ScaleTime<number, number>,
	xAccessor: (row: Row) => Date,
): number {
	let bestIndex = 0
	let bestDist = Number.POSITIVE_INFINITY
	for (let i = 0; i < data.length; i += 1) {
		const row = data[i]
		if (!row) continue
		const dist = Math.abs(xScale(xAccessor(row)) - x)
		if (dist < bestDist) {
			bestDist = dist
			bestIndex = i
		}
	}
	return bestIndex
}

/** Resolves plot-space drag edges into a `ChartSelection` with start/end row indices. */
export function selectionOf(
	edges: { readonly startX: number; readonly endX: number } | null,
	data: readonly Row[],
	xScale: ScaleTime<number, number>,
	xAccessor: (row: Row) => Date,
): ChartSelection | null {
	if (edges === null || data.length === 0) return null
	const i0 = nearestRowIndex(edges.startX, data, xScale, xAccessor)
	const i1 = nearestRowIndex(edges.endX, data, xScale, xAccessor)
	return {
		startX: Math.min(edges.startX, edges.endX),
		endX: Math.max(edges.startX, edges.endX),
		startIndex: Math.min(i0, i1),
		endIndex: Math.max(i0, i1),
		active: true,
	}
}
