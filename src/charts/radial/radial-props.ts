// Derived from Poggen/fluid-effect-ui at faa9e205 (MIT).
import type { JSX } from '@solidjs/web'

import type { StyleInput } from '../style'

/** Circular baseline, angular ticks, category labels and value guides. */
export type RadialAxisOptions = {
	/** Draw the baseline at `layout.center`. @default true */
	readonly showCircle?: boolean
	/** Draw bin ticks in radial orientation; angular rings never draw these ticks. @default true */
	readonly showTicks?: boolean
	/** Explicit value ticks, or the desired d3 tick count. Defaults to no ticks when chart `maxValue` is omitted, otherwise a count of 5. */
	readonly valueTicks?: number | ReadonlyArray<number>
	/** Value-label format; percent appends `%` without scaling, temperature appends `°F`. @default 'number' */
	readonly valueTickFormat?: 'number' | 'compact' | 'percent' | 'temperature'
	/** Draw a bin tick every N bins, truncated to an integer and clamped to at least 1. @default 1 */
	readonly tickStep?: number
	/** Category-label direction; radial and tangential labels flip to remain readable across the circle. @default 'horizontal' */
	readonly labelOrientation?: 'horizontal' | 'radial' | 'tangential'
}

/** Pattern inside each dot; the pattern itself uses the series or ghost color. */
export type RadialDotPattern = {
	/** Pattern tile geometry. @default 'diagonal-up' */
	readonly preset?: 'diagonal-up' | 'diagonal-down' | 'cross' | 'dots'
	/** Dot-outline color, defaulting to the dot color. `none` removes the outline and its half-unit radius inset. */
	readonly stroke?: string
	/** Pattern-line width in SVG user units before normalization to the dot diameter; unused by the dots preset. @default 1 */
	readonly strokeWidth?: number
}

/** Stacked values represented by rows of dots, optionally with future ghost values. */
export type RadialDotBarOptions = {
	/** Field supplying ghost heights for bins classified as future by `trackNow`; omitted means no ghosts. */
	readonly ghostDataKey?: string
	/** Ghost-dot color. @default 'var(--foreground)' */
	readonly ghostColor?: string
	/** Base ghost-dot opacity before hover dimming. @default 0.22 */
	readonly ghostOpacity?: number
	/** Value filling all rows. Defaults to the maximum of present stacked values and future ghost values, with a minimum of 1. */
	readonly maxValue?: number
	/** `grid` keeps arc spacing constant; `columns` places one dot per bin per row. @default 'grid' */
	readonly layout?: 'grid' | 'columns'
	/** Number of concentric dot rows; the reference accepts integers from 1 to 60. @default 14 */
	readonly rows?: number
	/** Present-dot diameter as a fraction of radial row spacing, before the pattern-outline inset. @default 0.44 */
	readonly dotSize?: number
	/** Ghost-dot diameter as a fraction of radial row spacing, before the pattern-outline inset. @default 0.26 */
	readonly ghostDotSize?: number
	/** Fraction of the row count over which a series ramps from `rampFrom` to full opacity. @default 0.5 */
	readonly rampExtent?: number
	/** Opacity multiplier for marks outside the hovered bin or legend series. @default 0.35 */
	readonly fadedOpacity?: number
	/** Patterns indexed by series `dataKey`; the reserved `ghost` key styles future ghost dots. */
	readonly patterns?: Readonly<Record<string, RadialDotPattern>>
	/** Labels placed at bin-center angles and 0.89 of the chart radius. */
	readonly annotations?: ReadonlyArray<{
		/** Zero-based bin index determining the annotation angle. */
		readonly index: number
		/** Annotation text. */
		readonly label: string
		/** Annotation text color. @default 'var(--chart-label)' */
		readonly color?: string
	}>
}

/** Positive series values stacked outward within each angular bin. */
export type RadialBarOptions = {
	/** Override the layer's radial-scale maximum; omitted uses the chart domain. */
	readonly maxValue?: number
	/** Opacity multiplier for marks outside the hovered bin or legend series. @default 0.35 */
	readonly fadedOpacity?: number
	/** Total gap as a fraction of each bin's angle. The pinned reference reads this override only when `maxValue` is also supplied. @default 0.12 */
	readonly gap?: number
	/** Rounded bar corners in SVG user units. @default 1 */
	readonly cornerRadius?: number
}

/** Positive series values stacked around one concentric ring per data row. */
export type RadialRingBarOptions = {
	/** Rounded corners in SVG user units. Defaults to 0 for value segments and 3 for their tracks. */
	readonly cornerRadius?: number
	/** Gap between adjacent value segments, measured along each ring's centerline in SVG user units. @default 0 */
	readonly segmentGap?: number
	/** Opacity multiplier for marks outside the hovered ring or legend series. @default 0.35 */
	readonly fadedOpacity?: number
}

/** Catmull–Rom radial line with hover cursors and an optional current-value marker. */
export type RadialLineOptions = {
	/** Numeric row field traced by the line; missing or null values break the path. */
	readonly dataKey: string
	/** Override the layer's radial-scale maximum; omitted uses the chart domain. */
	readonly maxValue?: number
	/** Line and hover-cursor color. Defaults to the matching series color, or `var(--chart-foreground-muted)` when no series matches. */
	readonly stroke?: string
	/** Base line opacity before hover dimming. @default 1 */
	readonly strokeOpacity?: number
	/** Line width in SVG user units. @default 2 */
	readonly strokeWidth?: number
	/** Use a `4 4` SVG dash pattern. @default false */
	readonly dash?: boolean
	/** Show a cursor dot at the selected bin's value. @default true */
	readonly showMarkers?: boolean
	/** Show the pulsing marker at `nowIndex` when its value exists. Defaults to true unless a full-circle line has values in every bin and closes on itself. */
	readonly showNowMarker?: boolean
}

/** Filled band between a lower value and a radial value curve. */
export type RadialAreaOptions = {
	/** Numeric row field for the upper edge; missing or null values break the path unless `ghostDataKey` supplies a value. */
	readonly dataKey: string
	/** Numeric row field for the lower edge; missing values default to the chart-domain minimum. */
	readonly lowerDataKey?: string
	/** Override the layer's radial-scale maximum; omitted uses the chart domain. */
	readonly maxValue?: number
	/** Area color. Defaults to the matching series color, or `var(--chart-foreground-muted)` when no series matches. */
	readonly fill?: string
	/** Base area opacity, also applied to its optional outline, before hover dimming. @default 0.22 */
	readonly fillOpacity?: number
	/** d3 interpolation for the area edges. @default 'catmullRom' */
	readonly curve?: 'catmullRom' | 'basis' | 'linear'
	/** Fallback numeric field used wherever `dataKey` has no finite value. */
	readonly ghostDataKey?: string
	/** Optional area-outline color; omitted means no outline. */
	readonly stroke?: string
	/** Area-outline width in SVG user units, used when `stroke` is supplied. @default 1 */
	readonly strokeWidth?: number
}

/** Spring-driven indicator running from the inner tick ring to `layout.scrubberOuter`. */
export type RadialScrubberOptions = {
	/** Solid line with an outer dot, dashed line, or a gradient that fades toward the inner edge. @default 'solid' */
	readonly variant?: 'solid' | 'dashed' | 'gradient'
	/** Indicator color. @default 'var(--chart-indicator-color)' */
	readonly color?: string
}

/** Layers paint in array order, from back to front. */
export type RadialLayer =
	| {
			/** Draw axes and labels. */
			readonly kind: 'axis'
			/** Axis geometry and label options. */
			readonly props: RadialAxisOptions
	  }
	| {
			/** Draw stacked dot rows. */
			readonly kind: 'dot-bar'
			/** Dot layout, paint and annotation options. */
			readonly props: RadialDotBarOptions
	  }
	| {
			/** Draw bars extending radially within angular bins. */
			readonly kind: 'bar'
			/** Radial bar geometry and paint options. */
			readonly props: RadialBarOptions
	  }
	| {
			/** Draw angular value segments in concentric rings. */
			readonly kind: 'ring-bar'
			/** Ring segment geometry and paint options. */
			readonly props: RadialRingBarOptions
	  }
	| {
			/** Draw a radial line. */
			readonly kind: 'line'
			/** Line field, paint and marker options. */
			readonly props: RadialLineOptions
	  }
	| {
			/** Draw a filled radial area or range band. */
			readonly kind: 'area'
			/** Area fields, interpolation and paint options. */
			readonly props: RadialAreaOptions
	  }
	| {
			/** Draw the selected-bin indicator. */
			readonly kind: 'scrubber'
			/** Indicator appearance options. */
			readonly props: RadialScrubberOptions
	  }

/** A numeric data field participating in stacks, domain calculation, totals and legend hover. */
export type RadialSeries = {
	/** Numeric row field for this series. */
	readonly dataKey: string
	/** Legend label. Defaults to `dataKey`. */
	readonly label?: string
	/** Series color. Defaults to `--chart-1` through `--chart-5`, cycling by series index. */
	readonly color?: string
	/** Base opacity of this series' bars and dots. Line and area layers have their own opacity options. @default 1 */
	readonly opacity?: number
	/** Dot-opacity multiplier at the innermost row, ramping to 1 over the layer's `rampExtent`. @default 1 */
	readonly rampFrom?: number
}

/** Center statistic and detail text, updated when the selected bin changes. */
export type RadialCenter = {
	/** Field for the selected value. At rest uses this series' total when available; omitted sums all series. */
	readonly dataKey?: string
	/** Comparison field for the selected row. Supplies the displayed value when `dataKey` is absent; when both values exist, their signed difference replaces the detail. */
	readonly comparisonDataKey?: string
	/** Text after the signed comparison difference. @default 'vs yesterday' */
	readonly comparisonLabel?: string
	/** Field for the selected row's label, falling back to the chart's category label. */
	readonly labelDataKey?: string
	/** Text before the selected row's label. @default '' */
	readonly hoverLabelPrefix?: string
	/** Text after the selected row's label. @default '' */
	readonly hoverLabelSuffix?: string
	/** Override the statistic at rest; selection still displays the selected row's value. */
	readonly value?: number
	/** Label shown with no selection. Defaults to the chart's `ariaLabel`. */
	readonly defaultLabel?: string
	/** Text before the animated value. @default '' */
	readonly prefix?: string
	/** Text after the animated value. Defaults to `%` for percent, `°F` for temperature, or an empty string otherwise. */
	readonly suffix?: string
	/** Number format; compact uses compact notation, temperature permits one fractional digit, and other formats use whole numbers. Percent does not scale the value. @default 'number' */
	readonly unit?: 'number' | 'compact' | 'percent' | 'temperature'
	/** Detail text used when no comparison difference or complete value/total pair is available. */
	readonly detail?: string
	/** Selected-row field for the first number in the detail `value of total`. Requires `detailTotalKey`. */
	readonly detailValueKey?: string
	/** Selected-row field for the second number in the detail `value of total`. Requires `detailValueKey`. */
	readonly detailTotalKey?: string
	/** Text appended to a generated `value of total` detail. @default '' */
	readonly detailSuffix?: string
}

/** Data and geometry shared by the radial shell and its layers. */
export type RadialConfigProps = {
	/** Unique chart identifier, also used to scope SVG pattern and gradient IDs. */
	readonly id: string
	/** Accessible SVG name and fallback label for the center statistic. */
	readonly ariaLabel: string
	/** Ordered bins or rings. Numeric fields supply values; null marks missing or future values. */
	readonly data: ReadonlyArray<Readonly<Record<string, string | number | null>>>
	/** Series in stacking and legend order. */
	readonly series: ReadonlyArray<RadialSeries>
	/** Ordered drawing layers; later layers paint above earlier ones. */
	readonly layers: ReadonlyArray<RadialLayer>
	/** Category field; time mode accepts UTC timestamps in milliseconds or parseable date strings. @default 'time' */
	readonly xDataKey?: string
	/** Angular labels: four clock hours, the first bin of each UTC month, or every category. Bins remain equally spaced in all modes. @default 'clock' */
	readonly angleType?: 'clock' | 'time' | 'band'
	/** `radial` selects bins by angle; `angular` selects concentric rings by radius and uses angular value-axis guides. Pair angular orientation with ring-bar layers. @default 'radial' */
	readonly orientation?: 'radial' | 'angular'
	/** Starting angle in degrees, clockwise from 12 o'clock. @default 0 */
	readonly startAngle?: number
	/** Ending angle in degrees; defaults to `startAngle + 360`. The resulting span is clamped to one turn in either direction. */
	readonly endAngle?: number
	/** Crop a partial arc's viewBox to its bounds and center; false retains the full square stage. @default true */
	readonly fitArc?: boolean
	/** Classify a bin as future when all series values are missing, excluding it from totals and enabling dot ghosts. Defaults to true in clock mode and false otherwise. */
	readonly trackNow?: boolean
	/** Zero-based current bin for the resting scrubber and current-value markers; defaults to the last nonfuture bin and is capped at the final data row. */
	readonly nowIndex?: number
	/** Domain maximum: a fixed number, largest individual value (`auto`), or largest row sum of positive values (`stacked`, also the default). Includes `valueKeys`. */
	readonly maxValue?: number | 'auto' | 'stacked'
	/** Domain minimum: a fixed number or smallest finite value (`auto`). @default 0 */
	readonly minValue?: number | 'auto'
	/** Additional numeric fields included alongside series fields when computing the value domain. */
	readonly valueKeys?: ReadonlyArray<string>
	/** Round an automatically computed domain outward with d3 nice ticks; ignored when `maxValue` is numeric. @default true */
	readonly niceValues?: boolean
	/** Empty fraction of each concentric ring's radial slot, clamped to 0–0.95. @default 0.3 */
	readonly ringGap?: number
	/** Maximum host width in CSS pixels; half this value defines the SVG geometry radius. @default 640 */
	readonly maxWidth?: number
	/** Animate the SVG/bin entrances and spring the scrubber; reduced-motion preference also disables these motions. @default true */
	readonly animate?: boolean
	/** Controlled selected bin or ring; null clears selection. Omit to use internal pointer and keyboard selection. */
	readonly hoveredIndex?: number | null
	/** Ring positions as fractions of the chart radius, merged with the defaults below. */
	readonly layout?: {
		/** Baseline radius and half-width of the center statistic. @default 0.37 */
		readonly center?: number
		/** Inner radius of bin ticks and the scrubber. @default 0.38 */
		readonly tickInner?: number
		/** Outer radius of minor bin ticks. @default 0.393 */
		readonly tickMinorOuter?: number
		/** Outer radius of major bin ticks. @default 0.405 */
		readonly tickMajorOuter?: number
		/** Inner edge of the value band, mapped from the domain minimum. @default 0.408 */
		readonly bandInner?: number
		/** Outer edge of the value band, mapped from the domain maximum. @default 0.83 */
		readonly bandOuter?: number
		/** Outer radius of the scrubber. @default 0.895 */
		readonly scrubberOuter?: number
		/** Radius of clock, time and category labels. @default 0.955 */
		readonly axisLabel?: number
	}
	/** Show the center statistic with these options; omitted renders no center content. */
	readonly center?: RadialCenter
	/** Show the interactive series legend with these options; omitted renders no legend. */
	readonly legend?: {
		/** Show each series' nonfuture total after its label. @default true */
		readonly showValues?: boolean
		/** Text appended to formatted legend totals. @default '' */
		readonly suffix?: string
	}
}

/** Data, layers and host attributes of the styled `RadialChart`. */
export type RadialChartProps = RadialConfigProps &
	Omit<
		JSX.HTMLAttributes<HTMLDivElement>,
		keyof RadialConfigProps | 'children' | 'style'
	> & {
		/** Inline styles on the chart host. */
		readonly style?: StyleInput
		/** Called on pointer or keyboard selection, including clearing the selection. */
		readonly onHoverChange?: (index: number | null) => void
	}
