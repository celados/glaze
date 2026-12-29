// Ported from bklit-tanstack-charts (MIT) migrated/charts/radar/grid.ts at 9bdabac.
/** Options of the grid rings of a `RadarChart`. */
export interface RadarGridProps {
	/**
	 * Print the value of each grid ring along the first spoke.
	 * @default true
	 */
	readonly showLabels?: boolean
	/**
	 * Colour of the grid lines.
	 * @default "var(--gc-border)"
	 */
	readonly stroke?: string
	/**
	 * Opacity of the grid lines, from 0 to 1.
	 * @default 0.6
	 */
	readonly strokeOpacity?: number
	/** Extra class name for the grid lines. */
	readonly class?: string
}
