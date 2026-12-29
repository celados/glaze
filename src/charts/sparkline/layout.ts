/* @license Effect UI sparkline layout, MIT (Poggen/fluid-effect-ui at faa9e205). */
import type { SparklineConfigProps, SparklineLayout } from './types'

import {
	buildSparklineAreaPath,
	buildSparklineBarsPath,
	buildSparklineLinePath,
	computeSparklineDomain,
	computeSparklineLayout,
	resolveSparklinePadding,
} from './geometry'

export const sparklineWidth = 180

export const sparklineHeight = (config: SparklineConfigProps) =>
	config.height ?? 32

export const sparklineKind = (config: SparklineConfigProps) =>
	config.kind === 'bar' ? 'band' : 'point'

export const sparklinePadding = (config: SparklineConfigProps) =>
	resolveSparklinePadding(config.padding, config.kind === 'bar' ? 2 : 4)

export const sparklineValues = (config: SparklineConfigProps) =>
	config.data.map(({ value }) => value ?? Number.NaN)

export function sparklineLayout(config: SparklineConfigProps, width: number) {
	const values = sparklineValues(config)
	const lower = config.yDomain?.[0]
	const upper = config.yDomain?.[1]
	const domain = computeSparklineDomain(values, {
		includeZero: config.kind === 'bar',
		...(lower == null && upper == null
			? {}
			: { yDomain: [lower ?? undefined, upper ?? undefined] as const }),
	})
	return computeSparklineLayout(values, {
		width,
		height: sparklineHeight(config),
		padding: sparklinePadding(config),
		kind: sparklineKind(config),
		domain,
	})
}

export const sparklineStrokePath = (
	config: SparklineConfigProps,
	layout: SparklineLayout,
) => buildSparklineLinePath(layout.points, config.curve ?? 'monotone')

export function sparklineFillPath(
	config: SparklineConfigProps,
	layout: SparklineLayout,
) {
	if (config.kind === 'bar')
		return buildSparklineBarsPath(layout, {
			gap: config.barGap ?? 2,
			radius: config.barRadius ?? 1,
		})
	return buildSparklineAreaPath(
		layout.points,
		config.curve ?? 'monotone',
		layout.baselineY,
	)
}
