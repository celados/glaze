// Effect UI's Sparkline (MIT, Poggen/fluid-effect-ui at faa9e205) as Glaze's `SparklineChart`.
import type { SparklineChartProps } from '../charts/sparkline'

import { SparklineShell } from '../charts/sparkline'

export type {
	SparklineChartProps,
	SparklineCrosshair,
	SparklineCurve,
	SparklineDatum,
	SparklineFill,
	SparklineKind,
	SparklineLayout,
	SparklinePadding,
	SparklinePoint,
	SparklineSpringConfig,
} from '../charts/sparkline'

/**
 * Compact inline sparkline (`area`, `line`, or `bar`) with spring-damped crosshair and dot,
 * segment highlight, clip-path entrance reveal, smooth data transitions, keyboard navigation,
 * and optional controlled `hoverIndex` for synchronised groups.
 */
export function SparklineChart(props: SparklineChartProps) {
	return <SparklineShell {...props} />
}
