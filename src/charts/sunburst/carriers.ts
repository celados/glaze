// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/carriers.ts at 9bdabac.

/** Props for customizing a single sunburst segment (`segments` prop on `SunburstChart`). */
export interface SunburstSegmentProps {
	/** Arc index to customize, from the `arcs` array returned by `buildArcs`. */
	readonly index: number
	/** Color override for this segment. */
	readonly color?: string
	/** Plain fill color override. Patterns and gradients are not supported. */
	readonly fill?: string
	/**
	 * Fill opacity override (0 to 1).
	 * @default 1 for the innermost visible ring, then fading with depth down to 0.45
	 */
	readonly fillOpacity?: number
}

/** Props for configuring sunburst segment labels (`labels` prop on `SunburstChart`). */
export interface SunburstLabelsProps {
	/**
	 * Label font size in pixels.
	 * @default 11
	 */
	readonly fontSize?: number
	/**
	 * Label text color.
	 * @default "var(--chart-label)"
	 */
	readonly fill?: string
	/**
	 * Color of the halo behind the label text.
	 * @default "var(--chart-background)"
	 */
	readonly stroke?: string
	/**
	 * Width in pixels of the halo behind the label text. Use `0` to disable it.
	 * @default 2.5
	 */
	readonly strokeWidth?: number
}
