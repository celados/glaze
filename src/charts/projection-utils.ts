import type { HistoryPoint } from './projection-forecast'
import type { ChartDatum, ProjectionPoint } from './types'

// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/projection-utils.ts at 9bdabac.
import { isFiniteNumber, isString } from './guards'
import { buildAutoFutureValues } from './projection-forecast'

// Fallback x-interval when the series has no usable adjacent-row or span delta (one day in ms).
const FALLBACK_INTERVAL_MS_PER_DAY = 86_400_000

type ProjectionMode = 'auto' | 'target' | 'manual'
type ProjectionAutoMethod = 'linearRegression' | 'lastSegment'
type ProjectionPathDensity = 'stepped' | 'endpoints'

interface BuildProjectionPathOptions {
	readonly sourceData: ChartDatum[]
	readonly seriesKey: string
	readonly xDataKey?: string
	readonly mode: ProjectionMode
	readonly autoMethod?: ProjectionAutoMethod
	readonly pathDensity?: ProjectionPathDensity
	readonly startIndex?: number
	readonly horizonPoints?: number
	readonly endValue?: number
	readonly points?: ProjectionPoint[]
}

const readDate = (
	row: Readonly<ChartDatum>,
	xDataKey: string,
): Date | undefined => {
	const raw = row[xDataKey]
	if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
		return raw
	}
	if (isFiniteNumber(raw)) {
		const date = new Date(raw)
		return Number.isNaN(date.getTime()) ? undefined : date
	}
	if (isString(raw)) {
		const date = new Date(raw)
		return Number.isNaN(date.getTime()) ? undefined : date
	}
	return undefined
}

const readValue = (
	row: Readonly<ChartDatum>,
	seriesKey: string,
): number | undefined => {
	const raw = row[seriesKey]
	return isFiniteNumber(raw) ? raw : undefined
}

const resolveStartIndex = (
	sourceData: readonly Readonly<ChartDatum>[],
	startIndex: number | undefined,
): number => {
	if (!isFiniteNumber(startIndex)) {
		return Math.max(0, sourceData.length - 1)
	}
	return Math.min(Math.max(0, Math.floor(startIndex)), sourceData.length - 1)
}

const intervalFromAdjacentRows = (
	sourceData: readonly Readonly<ChartDatum>[],
	xDataKey: string,
	startIndex: number,
): number | undefined => {
	if (startIndex < 1) {
		return undefined
	}
	const prevRow = sourceData.at(startIndex - 1)
	const currentRow = sourceData.at(startIndex)
	const prev = prevRow === undefined ? undefined : readDate(prevRow, xDataKey)
	const current =
		currentRow === undefined ? undefined : readDate(currentRow, xDataKey)
	if (!(prev && current)) {
		return undefined
	}
	const delta = current.getTime() - prev.getTime()
	return delta > 0 ? delta : undefined
}

const intervalFromSeriesSpan = (
	sourceData: readonly Readonly<ChartDatum>[],
	xDataKey: string,
): number | undefined => {
	if (sourceData.length < 2) {
		return undefined
	}
	const firstRow = sourceData.at(0)
	const lastRow = sourceData.at(-1)
	const first =
		firstRow === undefined ? undefined : readDate(firstRow, xDataKey)
	const last = lastRow === undefined ? undefined : readDate(lastRow, xDataKey)
	if (!(first && last)) {
		return undefined
	}
	const span = last.getTime() - first.getTime()
	return span > 0 ? span / (sourceData.length - 1) : undefined
}

const resolveIntervalMs = (
	sourceData: readonly Readonly<ChartDatum>[],
	xDataKey: string,
	startIndex: number,
): number =>
	intervalFromAdjacentRows(sourceData, xDataKey, startIndex) ??
	intervalFromSeriesSpan(sourceData, xDataKey) ??
	FALLBACK_INTERVAL_MS_PER_DAY

const readHistoryPoint = (
	row: Readonly<ChartDatum> | undefined,
	seriesKey: string,
	xDataKey: string,
): HistoryPoint | undefined => {
	if (row === undefined) {
		return undefined
	}
	const date = readDate(row, xDataKey)
	const value = readValue(row, seriesKey)
	if (date === undefined || value === undefined) {
		return undefined
	}
	return { timeMs: date.getTime(), value }
}

interface CollectHistoryPointsOptions {
	readonly sourceData: readonly Readonly<ChartDatum>[]
	readonly seriesKey: string
	readonly xDataKey: string
	readonly startIndex: number
}

const collectHistoryPoints = (
	options: Readonly<CollectHistoryPointsOptions>,
): HistoryPoint[] => {
	const { sourceData, seriesKey, xDataKey, startIndex } = options
	const historyPoints: HistoryPoint[] = []
	for (let rowIndex = 0; rowIndex <= startIndex; rowIndex += 1) {
		const point = readHistoryPoint(sourceData.at(rowIndex), seriesKey, xDataKey)
		if (point !== undefined) {
			historyPoints.push(point)
		}
	}
	return historyPoints
}

const buildTargetPath = (options: {
	readonly anchorTime: number
	readonly anchorValue: number
	readonly endValue: number
	readonly horizonPoints: number
	readonly intervalMs: number
}): ProjectionPoint[] => {
	const { anchorTime, anchorValue, endValue, horizonPoints, intervalMs } =
		options
	const endTime = anchorTime + intervalMs * horizonPoints
	return [
		{ date: new Date(anchorTime), value: anchorValue },
		{ date: new Date(endTime), value: endValue },
	]
}

interface ProjectionAnchor {
	readonly anchorTime: number
	readonly anchorValue: number
	readonly intervalMs: number
	readonly startIndex: number
}

interface ResolveProjectionAnchorOptions {
	readonly sourceData: readonly Readonly<ChartDatum>[]
	readonly seriesKey: string
	readonly xDataKey: string
	readonly startIndexProp: number | undefined
}

const readAnchorPoint = (
	anchorRow: Readonly<ChartDatum>,
	seriesKey: string,
	xDataKey: string,
):
	| { readonly anchorTime: number; readonly anchorValue: number }
	| undefined => {
	const anchorDate = readDate(anchorRow, xDataKey)
	const anchorValue = readValue(anchorRow, seriesKey)
	if (anchorDate === undefined || anchorValue === undefined) {
		return undefined
	}
	return { anchorTime: anchorDate.getTime(), anchorValue }
}

const resolveProjectionAnchor = (
	options: Readonly<ResolveProjectionAnchorOptions>,
): ProjectionAnchor | undefined => {
	const { sourceData, seriesKey, xDataKey, startIndexProp } = options
	const startIndex = resolveStartIndex(sourceData, startIndexProp)
	const anchorRow = sourceData.at(startIndex)
	const anchor =
		anchorRow === undefined
			? undefined
			: readAnchorPoint(anchorRow, seriesKey, xDataKey)
	if (sourceData.length === 0 || anchor === undefined) {
		return undefined
	}
	const intervalMs = resolveIntervalMs(sourceData, xDataKey, startIndex)
	return {
		anchorTime: anchor.anchorTime,
		anchorValue: anchor.anchorValue,
		intervalMs,
		startIndex,
	}
}

/** Builds forecast `ProjectionPoint[]` from historical rows (`"auto"`, `"target"`, or `"manual"` mode). */
const buildProjectionPath = (
	options: Readonly<BuildProjectionPathOptions>,
): ProjectionPoint[] => {
	const {
		sourceData,
		seriesKey,
		xDataKey = 'date',
		mode,
		autoMethod = 'linearRegression',
		pathDensity = 'endpoints',
		startIndex: startIndexProp,
		horizonPoints = 6,
		endValue,
		points,
	} = options

	if (mode === 'manual' && points && points.length >= 2) {
		return points.map((point) => ({
			date: new Date(point.date),
			value: point.value,
		}))
	}

	const anchor = resolveProjectionAnchor({
		seriesKey,
		sourceData,
		startIndexProp,
		xDataKey,
	})
	if (anchor === undefined) {
		return []
	}

	if (mode === 'target' && isFiniteNumber(endValue)) {
		return buildTargetPath({
			anchorTime: anchor.anchorTime,
			anchorValue: anchor.anchorValue,
			endValue,
			horizonPoints,
			intervalMs: anchor.intervalMs,
		})
	}

	return buildAutoFutureValues({
		anchorTime: anchor.anchorTime,
		anchorValue: anchor.anchorValue,
		autoMethod,
		historyPoints: collectHistoryPoints({
			seriesKey,
			sourceData,
			startIndex: anchor.startIndex,
			xDataKey,
		}),
		horizonPoints,
		intervalMs: anchor.intervalMs,
		pathDensity,
	})
}

export { buildProjectionPath }
export type {
	BuildProjectionPathOptions,
	ProjectionAutoMethod,
	ProjectionMode,
	ProjectionPathDensity,
}
