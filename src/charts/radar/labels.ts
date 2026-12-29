// Ported from bklit-tanstack-charts (MIT) migrated/charts/radar/labels.ts at 9bdabac.
/** Options of the metric labels of a `RadarChart`. */
export interface RadarLabelsProps {
	/**
	 * Distance in pixels between the outer grid ring and the labels.
	 * @default 24
	 */
	readonly offset?: number
	/**
	 * Font size of the labels in pixels.
	 * @default 11
	 */
	readonly fontSize?: number
	/**
	 * Dim the labels at rest and brighten them while a series is hovered.
	 * @default false
	 */
	readonly interactive?: boolean
	/** Extra class name for the labels. */
	readonly class?: string
}
