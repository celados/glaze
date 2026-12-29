// Ported from bklit-tanstack-charts (MIT) migrated/charts/radar/area.ts at 9bdabac.
import { CHART_PALETTE } from '../palette'

/** Options of one series of a `RadarChart`. */
export interface RadarAreaProps {
	/**
	 * Index of the series this element draws, matching its position in the `data` array of the chart. Entries with an index outside the array are ignored.
	 */
	readonly index: number
	/**
	 * Colour of the series. Takes precedence over the data item's `color`, which in turn takes precedence over the `--chart-1` to `--chart-5` palette (by index).
	 */
	readonly color?: string
	/**
	 * Draw a dot at each metric value.
	 * @default true
	 */
	readonly showPoints?: boolean
	/**
	 * Draw an outline around the polygon.
	 * @default true
	 */
	readonly showStroke?: boolean
	/**
	 * Draw a glow behind the polygon while the series is hovered.
	 * @default true
	 */
	readonly showGlow?: boolean
	/** Extra class name for the polygon. */
	readonly class?: string
}

/**
 * Default series colours, applied by index and repeated: `--chart-1` to `--chart-5`. Exported as `defaultRadarColors`.
 */
export const DEFAULT_RADAR_COLORS: string[] = [...CHART_PALETTE]

export const radarAreaColor = (
	a: RadarAreaProps,
	data: readonly { readonly color?: string }[],
): string =>
	a.color ??
	data.at(a.index)?.color ??
	DEFAULT_RADAR_COLORS.at(a.index % DEFAULT_RADAR_COLORS.length) ??
	'var(--chart-1)'
