// The props of ChoroplethChart: the migration's ChoroplethChartProps with its `ChoroplethFeatureComponent`, `ChoroplethGraticule` and `ChoroplethTooltip` carrier children replaced by data props.
import type { FeatureCollection, Geometry } from 'geojson'

import type { EnterTransition } from '../../motion/chart/phase'
import type { StyleInput } from '../style'
import type {
	ChoroplethFeatureProperties,
	ChoroplethFeatureProps,
	ChoroplethGraticuleProps,
	ChoroplethTooltipProps,
	Margin,
} from './types'
import type { TransformMatrix } from './zoom'

/** Props of `ChoroplethChart`. */
export interface ChoroplethChartProps {
	/** GeoJSON `FeatureCollection` to draw, with one feature per region. Pass GeoJSON objects: TopoJSON is not read, so convert it first (for example with `topojson-client`'s `feature()`). */
	readonly data: FeatureCollection<Geometry, ChoroplethFeatureProperties>
	/**
	 * Chart margins in pixels. Any side you omit keeps its default.
	 * @default { top: 0, right: 0, bottom: 0, left: 0 }
	 */
	readonly margin?: Partial<Margin>
	/**
	 * Duration of the enter animation in milliseconds.
	 * @default 800
	 */
	readonly animationDuration?: number
	/**
	 * Enter transition (a spring or a cubic-bezier tween), in seconds.
	 * @default a tween of `animationDuration` on the reveal curve
	 */
	readonly enterTransition?: EnterTransition
	/**
	 * Changing this value replays the enter animation.
	 * @default ""
	 */
	readonly revealSignature?: string
	/**
	 * Aspect ratio of the chart as "width / height".
	 * @default "16 / 9"
	 */
	readonly aspectRatio?: string
	/** Projection scale of the Mercator projection. When omitted it follows the chart width. */
	readonly scale?: number
	/**
	 * Geographic center of the map as `[longitude, latitude]`.
	 * @default [0, 20]
	 */
	readonly center?: [number, number]
	/** Pixel offset of the projection center as `[x, y]`. When omitted the map is centered in the chart. */
	readonly translate?: [number, number]
	/**
	 * Enable zoom and pan with the mouse wheel, pinch, and drag.
	 * @default false
	 */
	readonly zoomEnabled?: boolean
	/**
	 * Minimum zoom scale.
	 * @default 0.5
	 */
	readonly zoomMin?: number
	/**
	 * Maximum zoom scale.
	 * @default 4
	 */
	readonly zoomMax?: number
	/**
	 * Initial zoom transform.
	 * @default the identity transform (no zoom, no pan)
	 */
	readonly initialZoom?: TransformMatrix
	/** Additional class name for the chart container. */
	readonly class?: string
	/** Inline styles for the chart container, merged over the defaults. */
	readonly style?: StyleInput
	/** Feature fill, stroke, dim and pattern options. `true` uses the defaults. */
	readonly feature?: ChoroplethFeatureProps | boolean
	/** Optional latitude/longitude graticule lines behind the features. `true` uses the defaults. */
	readonly graticule?: ChoroplethGraticuleProps | boolean
	/** Tooltip options shown on feature hover or keyboard focus. `true` uses the defaults. */
	readonly tooltip?: ChoroplethTooltipProps | boolean
	/**
	 * Accessible label of the chart.
	 * @default "Choropleth chart"
	 */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart. */
	readonly ariaDescription?: string
}
