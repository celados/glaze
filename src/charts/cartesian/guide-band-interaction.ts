// Ported from Poggen/fluid-effect-ui (MIT) at faa9e205.
import { dot } from '@tanstack/charts'

import type { OverlayDot } from '../../motion/chart/hover-overlay'
import type { AnyMark } from '../erased-types'
import type { TooltipRow } from '../tooltip/tooltip-primitives'
import type { Band, GuideLayer } from './guide-options'
import type { Row } from './series'

import { erase } from '../erase'
import { intFmt } from '../format'
import { yScaleForAxis } from './build-state'
import { axisId } from './series'

const numberAt = (row: Row, key: string): number | undefined => {
	const value = row[key]
	return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export const bandsForFocus = (layers: readonly GuideLayer[]) =>
	layers.flatMap((layer) =>
		layer.kind === 'band' && layer.props.showInTooltip !== false
			? [layer.props]
			: [],
	)

export const bandFocusPrefix = 'band-focus:'

export function bandFocusMarks(
	layers: readonly GuideLayer[],
	data: readonly Row[],
	x: (row: Row) => Date,
): AnyMark[] {
	return bandsForFocus(layers).flatMap((band, index) =>
		[band.lowerKey, band.upperKey].map((key, edge): AnyMark =>
			erase(
				dot(
					data.filter((row) => numberAt(row, key) !== undefined),
					{
						id: `${bandFocusPrefix}${index}:${edge}`,
						x,
						y: (row) => Number(row[key]),
						...yScaleForAxis(band.yAxisId),
						r: 0,
						fill: 'transparent',
					},
				),
			),
		),
	)
}

export function bandOverlayDots(layers: readonly GuideLayer[]): OverlayDot[] {
	return bandsForFocus(layers).flatMap((band) =>
		[band.lowerKey, band.upperKey].map((key) => ({
			yAxis: axisId(band.yAxisId),
			valueOf: (row: Row) => numberAt(row, key),
			glide: true,
			shapes: [
				{
					r: 5,
					fill: band.fill ?? 'var(--chart-line-primary)',
					stroke: 'var(--chart-background)',
					strokeWidth: 2,
				},
			],
		})),
	)
}

export const bandLabel = (band: Band): string =>
	band.label ??
	(band.upperKey === band.lowerKey
		? band.upperKey
		: `${band.lowerKey} – ${band.upperKey}`)

export function bandRangeLabel(band: Band, row: Row): string | undefined {
	const low = numberAt(row, band.lowerKey)
	const high = numberAt(row, band.upperKey)
	return low === undefined || high === undefined
		? undefined
		: `${intFmt(low)} – ${intFmt(high)}`
}

export function bandTooltipRows(
	bands: readonly Band[],
	row: Row,
): TooltipRow[] {
	return bands.flatMap((band) => {
		const value = bandRangeLabel(band, row)
		return value === undefined
			? []
			: [
					{
						label: bandLabel(band),
						color: band.fill ?? 'var(--chart-line-primary)',
						value,
					},
				]
	})
}
