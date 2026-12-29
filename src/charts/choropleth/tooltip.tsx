// Ported from bklit-tanstack-charts (MIT) migrated/charts/choropleth/tooltip.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'
import type { ChartBounds, ChartPoint } from '@tanstack/charts'

import { createMemo, Show } from 'solid-js'

import type { TooltipRow } from '../tooltip/tooltip-primitives'
import type { GeoGeometry, ProjectionHolder } from './focus'
import type { ChoroplethFeature, ChoroplethTooltipProps } from './types'

import { intFmt } from '../format'
import { TooltipBox, TooltipContent } from '../tooltip/tooltip-primitives'
import { centroidOf } from './focus'
import { FEATURES_ID } from './projection'

interface ScreenPoint {
	x: number
	y: number
}

const TOOLTIP_CLAMP = 60

const clamp = (value: number, min: number, size: number): number =>
	Math.max(min + TOOLTIP_CLAMP, Math.min(min + size - TOOLTIP_CLAMP, value))

// bklit's tooltip point: the projected geographic centroid (path.centroid skews toward Alaska/Russia), clamped to the unzoomed map so edge
// features keep their tooltip inside it, in base (unzoomed) space; bklit applies the zoom transform to it afterwards.
export const baseTooltipPoint = (
	holder: Readonly<ProjectionHolder>,
	feature: ChoroplethFeature,
): ScreenPoint | undefined => {
	const { chart, projection } = holder
	const [lon, lat] = centroidOf(feature)
	const base = projection?.([lon, lat])
	if (
		!chart ||
		!base ||
		!Number.isFinite(base[0]) ||
		!Number.isFinite(base[1])
	) {
		return undefined
	}
	return {
		x: clamp(base[0], chart.x, chart.width),
		y: clamp(base[1], chart.y, chart.height),
	}
}

// Hover anchors where bklit does (the zoomed base point). A keyboard stop is any feature with a visible piece, whose centroid can sit
// off screen while zoomed: then the anchor is the centre of the feature's largest visible piece, so the tooltip is next to what is drawn.
export const tooltipAnchor =
	(holder: Readonly<ProjectionHolder>, geometry: GeoGeometry) =>
	(
		points: readonly ChartPoint<ChoroplethFeature>[],
		context: { focus: { source: string }; plot: ChartBounds },
	): ScreenPoint | undefined => {
		const first = points.at(0)
		if (first === undefined) {
			return undefined
		}
		const { k, x: tx, y: ty } = holder.transform
		const zoomed = (point: Readonly<ScreenPoint>): ScreenPoint => ({
			x: point.x * k + tx,
			y: point.y * k + ty,
		})
		const base = baseTooltipPoint(holder, first.datum)
		const anchor = base
			? zoomed(base)
			: { x: first.x * k + tx, y: first.y * k + ty }
		if (context.focus.source !== 'keyboard') {
			return anchor
		}
		const { plot } = context
		if (
			anchor.x >= plot.x &&
			anchor.x <= plot.x + plot.width &&
			anchor.y >= plot.y &&
			anchor.y <= plot.y + plot.height
		) {
			return anchor
		}
		const piece = geometry.visibleCenter(first.datum)
		return piece ? zoomed({ x: piece[0], y: piece[1] }) : anchor
	}

interface TooltipCardProps {
	readonly config: Readonly<ChoroplethTooltipProps>
	readonly feature: ChoroplethFeature
	readonly index: number
}

function TooltipCard(props: TooltipCardProps) {
	const formatValue = () => props.config.formatValue ?? intFmt
	const valueLabel = () => props.config.valueLabel ?? 'Value'
	const name = () =>
		props.config.getFeatureName
			? props.config.getFeatureName(props.feature, props.index)
			: (props.feature.properties?.name ?? `Feature ${props.index}`)
	const rows = createMemo((): TooltipRow[] => {
		const value = props.config.getFeatureValue?.(props.feature, props.index)
		return value === undefined
			? []
			: [
					{
						color: 'var(--chart-1)',
						label: valueLabel(),
						value: formatValue()(value),
					},
				]
	})
	return (
		<TooltipBox
			backgroundColor={props.config.backgroundColor}
			class={props.config.class}
			panelStyle={props.config.panelStyle}
		>
			<Show
				when={props.config.content}
				fallback={<TooltipContent rows={rows()} title={name()} />}
			>
				{(renderContent) =>
					renderContent()({ feature: props.feature, index: props.index })
				}
			</Show>
		</TooltipBox>
	)
}

interface ChoroplethTooltipBodyProps {
	readonly config: ChoroplethTooltipProps | undefined
	readonly points: readonly ChartPoint<ChoroplethFeature>[]
	readonly defaultBody: JSX.Element
}

/** Tooltip body (bklit panel markup inside the native tooltip shell). */
export function ChoroplethTooltipBody(props: ChoroplethTooltipBodyProps) {
	const first = () => props.points.at(0)
	return (
		<Show
			when={
				props.config !== undefined &&
				first() !== undefined &&
				first()?.markId === FEATURES_ID
			}
			fallback={props.defaultBody}
		>
			<TooltipCard
				config={props.config as ChoroplethTooltipProps}
				feature={(first() as ChartPoint<ChoroplethFeature>).datum}
				index={(first() as ChartPoint<ChoroplethFeature>).datumIndex}
			/>
		</Show>
	)
}
