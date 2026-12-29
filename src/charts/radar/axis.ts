// Ported from bklit-tanstack-charts (MIT) migrated/charts/radar/axis.ts at 9bdabac.
/** Options of the spokes of a `RadarChart`. */
export interface RadarAxisProps {
	/**
	 * Colour of the axis lines.
	 * @default "var(--gc-border)"
	 */
	readonly stroke?: string
	/**
	 * Opacity of the axis lines, from 0 to 1.
	 * @default 0.6
	 */
	readonly strokeOpacity?: number
	/** Extra class name for the axis lines. */
	readonly class?: string
}
