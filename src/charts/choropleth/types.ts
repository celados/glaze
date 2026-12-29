// Ported from bklit-tanstack-charts (MIT) migrated/charts/choropleth/types.ts at 9bdabac.
import type { JSX } from '@solidjs/web'
import type { Feature, Geometry } from 'geojson'

import type { StyleInput } from '../style'

/** Properties of a GeoJSON feature. Other keys are allowed and passed through to your callbacks. */
interface ChoroplethFeatureProperties {
	/** Display name of the feature, used by the default tooltip. */
	readonly name?: string
	/** Optional identifier of the feature. */
	readonly id?: string | number
	readonly [key: string]: unknown
}

/** A GeoJSON feature of the map, with `name` and `id` properties. */
type ChoroplethFeature = Feature<Geometry, ChoroplethFeatureProperties | null>

interface Margin {
	readonly top: number
	readonly right: number
	readonly bottom: number
	readonly left: number
}

/** Props for configuring map features (`feature` prop on `ChoroplethChart`). */
interface ChoroplethFeatureProps {
	/**
	 * Solid fill color for every feature. Takes precedence over `getFeatureColor`.
	 * @default a cycle of the `--chart-scale-01` to `--chart-scale-05` variables, by feature index
	 */
	readonly fill?: string
	/**
	 * Border color of the features.
	 * @default "var(--gc-background)"
	 */
	readonly stroke?: string
	/**
	 * Border width of the features in pixels.
	 * @default 0.5
	 */
	readonly strokeWidth?: number
	/**
	 * Opacity of the other features while one is hovered or focused.
	 * @default 0.4
	 */
	readonly fadedOpacity?: number
	/** Returns a fill color per feature. Used when `fill` is not set. */
	readonly getFeatureColor?: (
		feature: ChoroplethFeature,
		index: number,
	) => string
	/** Pattern definitions (SVG `<pattern>` elements) that features can reference by id through `getFeaturePattern`. */
	readonly patterns?: JSX.Element
	/** Returns the id of a pattern to fill a feature with, or `null`/`undefined` to use the color. A pattern wins over `fill` and `getFeatureColor`. */
	readonly getFeaturePattern?: (
		feature: ChoroplethFeature,
		index: number,
	) => string | null | undefined
}

/** Props for configuring the map tooltip (`tooltip` prop on `ChoroplethChart`). */
interface ChoroplethTooltipProps {
	/** Custom tooltip content for a feature. Replaces the default name and value. */
	readonly content?: (props: {
		feature: ChoroplethFeature
		index: number
	}) => JSX.Element
	/**
	 * Formats the value in the default tooltip.
	 * @default integer formatting
	 */
	readonly formatValue?: (value: number) => string
	/**
	 * Returns the tooltip title of a feature.
	 * @default the feature's `properties.name`, or "Feature <index>"
	 */
	readonly getFeatureName?: (
		feature: ChoroplethFeature,
		index: number,
	) => string
	/** Returns the value shown for a feature. When it returns `undefined` the value row is hidden. */
	readonly getFeatureValue?: (
		feature: ChoroplethFeature,
		index: number,
	) => number | undefined
	/**
	 * Label of the value row.
	 * @default "Value"
	 */
	readonly valueLabel?: string
	/** Additional class name for the tooltip panel. */
	readonly class?: string
	/** Inline styles for the tooltip panel, for example a blur or border. */
	readonly panelStyle?: StyleInput
	/** Background color of the tooltip panel (a CSS variable or a color). */
	readonly backgroundColor?: string
}

/** Props for configuring graticule lines (`graticule` prop on `ChoroplethChart`). */
interface ChoroplethGraticuleProps {
	/**
	 * Color of the graticule lines.
	 * @default "rgba(255,255,255,0.1)"
	 */
	readonly stroke?: string
	/**
	 * Width of the graticule lines in pixels.
	 * @default 0.5
	 */
	readonly strokeWidth?: number
	/**
	 * Spacing of the lines as `[longitude, latitude]` in degrees.
	 * @default [10, 10]
	 */
	readonly step?: [number, number]
}

/** Tooltip anchor and feature while a tooltip is shown. */
interface ChoroplethTooltipData {
	/** Index of the hovered feature in `data.features`. */
	readonly featureIndex: number
	/** Horizontal tooltip anchor, relative to the chart. */
	readonly x: number
	/** Vertical tooltip anchor, relative to the chart. */
	readonly y: number
	/** The hovered feature. */
	readonly feature: ChoroplethFeature
}

// Hover mirror lives in an external store (no chart-level Solid state).
interface HoverStore {
	hovered: number | null
	tooltip: ChoroplethTooltipData | null
	version: number
	readonly listeners: Set<() => void>
	readonly subscribe: (listener: () => void) => () => void
	readonly set: (
		hovered: number | null,
		tooltip: ChoroplethTooltipData | null,
	) => void
}

export type {
	ChoroplethFeature,
	ChoroplethFeatureProperties,
	ChoroplethFeatureProps,
	ChoroplethGraticuleProps,
	ChoroplethTooltipData,
	ChoroplethTooltipProps,
	HoverStore,
	Margin,
}
