import type {
	GaugeLabelAlign,
	GaugeLabelPlacement,
	GaugeStatFormat,
} from './label'
// The props of GaugeChart: the migration's GaugeProps without the bklit-ui compatibility no-ops (`children`, `geometryScrubbing`). A gauge has no config-carrier children, so there is no table.
import type { GaugeEnterTransition } from './transition'

/** Gauge layout: `"arc"` around an arc, `"linear"` along a horizontal track. */
export type GaugeOrientation = 'arc' | 'linear'

export interface GaugeChartProps {
	/**
	 * `"arc"` draws the notches around an arc; `"linear"` lays them out along a horizontal track.
	 * @default "arc"
	 */
	readonly orientation?: GaugeOrientation
	/** Fill level from 0 to 100: the share of notches drawn in the active colour. */
	readonly value: number
	/**
	 * Number of notches.
	 * @default 40
	 */
	readonly totalNotches?: number
	/**
	 * Share of the track, in percent, reserved for the gaps between notches.
	 * @default 25
	 */
	readonly spacing?: number
	/**
	 * Radius in pixels used to round the corners of each notch. `0` keeps them sharp; large values are limited by the notch size and approach a capsule shape.
	 * @default 0
	 */
	readonly notchCornerRadius?: number
	/**
	 * `true` draws notches with parallel sides; `false` tapers them toward the centre (arc) or midline (linear). Defaults to `false` for arc gauges and `true` for linear gauges.
	 */
	readonly uniformWidth?: boolean
	/**
	 * Angle where the arc starts, in degrees. Arc gauges only.
	 * @default 135
	 */
	readonly startAngle?: number
	/**
	 * Angle where the arc ends, in degrees. Arc gauges only.
	 * @default 405
	 */
	readonly endAngle?: number
	/**
	 * Colour the notches along a gradient instead of one solid colour.
	 * @default false
	 */
	readonly useGradient?: boolean
	/**
	 * `[from, to]` colours for the active notches, interpolated along the notch index. Used when `useGradient` is on; defaults to `--chart-1` to `--chart-5`.
	 */
	readonly activeGradient?: readonly [string, string]
	/** `[from, to]` colours for the inactive notches. Used when `useGradient` is on; defaults to `activeGradient`. */
	readonly inactiveGradient?: readonly [string, string]
	/**
	 * Number shown in the label, which is drawn only when this is set. It is independent of `value`, so it can show a related figure such as revenue.
	 */
	readonly centerValue?: number
	/**
	 * Caption shown under (arc) or next to (linear) the `centerValue`.
	 * @default "Total"
	 */
	readonly defaultLabel?: string
	/** Text shown before the `centerValue`, for example `"$"`. */
	readonly prefix?: string
	/** Text shown after the `centerValue`, for example `"%"`. */
	readonly suffix?: string
	/**
	 * Number format for the `centerValue`, in `Intl.NumberFormat` terms (notation, currency, fraction digits and so on).
	 * @default { maximumFractionDigits: 0, notation: "standard" }
	 */
	readonly formatOptions?: GaugeStatFormat
	/**
	 * Where the label sits relative to a linear track. Arc gauges always draw the label in the centre.
	 * @default "top"
	 */
	readonly labelPlacement?: GaugeLabelPlacement
	/**
	 * Alignment of the label across the linear track: `"start"`, `"center"` or `"end"`.
	 * @default "start"
	 */
	readonly labelAlign?: GaugeLabelAlign
	/** Colour of the inactive notches. Defaults to the `--border` colour. */
	readonly inactiveFill?: string
	/** Colour of the active notches. Takes precedence over the gradient options. Defaults to `--chart-1`. */
	readonly activeFill?: string
	/**
	 * Fill opacity of the inactive notches, from 0 to 1.
	 * @default 0.8
	 */
	readonly inactiveFillOpacity?: number
	/**
	 * Fill opacity of the active notches, from 0 to 1.
	 * @default 1
	 */
	readonly activeFillOpacity?: number
	/** Extra class name for the root element. */
	readonly class?: string
	/**
	 * Fixed width in pixels. Omit to fill the parent. An arc gauge is fixed-size only when both `width` and `height` are set.
	 */
	readonly width?: number
	/**
	 * Fixed height in pixels. For a linear gauge this is the track thickness; when omitted the thickness is `linearHeight`.
	 */
	readonly height?: number
	/**
	 * Minimum width in pixels when the gauge fills its parent.
	 * @default 300 for arc gauges, 200 for linear gauges
	 */
	readonly minWidth?: number
	/**
	 * Length of the notches as a percentage of their full length, clamped to 5 to 100.
	 * @default 100
	 */
	readonly notchLengthPercent?: number
	/**
	 * Width of each notch as a percentage of its slot, along the track. Linear gauges only.
	 * @default 80
	 */
	readonly notchWidthPercent?: number
	/**
	 * Track thickness in pixels when `height` is not set. Linear gauges only.
	 * @default 24
	 */
	readonly linearHeight?: number
	/**
	 * Transition for each notch's entrance, in the shape used by the `motion` library (`type`, `duration` in seconds, `ease`, and spring values).
	 */
	readonly enterTransition?: GaugeEnterTransition
	/**
	 * Multiplier for the delay between notch entrances (limited to 0.25 to 2.5).
	 * @default 1
	 */
	readonly enterStaggerScale?: number
}
