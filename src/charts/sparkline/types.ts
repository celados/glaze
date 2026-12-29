/* @license Bklit UI / Effect UI sparkline types, MIT (Poggen/fluid-effect-ui at faa9e205). */
import type { JSX } from '@solidjs/web'

import type { StyleInput } from '../style'

/** Visual representation of a sparkline series. */
export type SparklineKind = 'area' | 'line' | 'bar'

/** Curve interpolation used for `line` and `area` sparklines. */
export type SparklineCurve = 'linear' | 'monotone' | 'natural' | 'step'

/** Area fill treatment under the stroke for `kind="area"`. */
export type SparklineFill = 'solid' | 'gradient'

/** Vertical hover guide line style, or `false` to hide the crosshair. */
export type SparklineCrosshair = false | 'solid' | 'dashed' | 'gradient'

/** Single point in a sparkline series. */
export interface SparklineDatum {
	/** Optional label for the point (such as a day or timestamp), read by surrounding UI like metric cards. */
	readonly label?: string
	/** Numeric value for this point, or `null` to leave a gap in the series. */
	readonly value: number | null
}

/** Inner padding around the sparkline plot area in pixels. */
export interface SparklinePadding {
	/** Top inset in pixels. */
	readonly top: number
	/** Right inset in pixels. */
	readonly right: number
	/** Bottom inset in pixels. */
	readonly bottom: number
	/** Left inset in pixels. */
	readonly left: number
}

/** Spring parameters for the hover guide and indicator dot (`motion-dom` `attachSpring`). */
export interface SparklineSpringConfig {
	/**
	 * Spring stiffness; higher values snap faster.
	 * @default 300
	 */
	readonly stiffness?: number
	/**
	 * Spring damping; higher values reduce overshoot.
	 * @default 30
	 */
	readonly damping?: number
}

/** Laid-out point in sparkline SVG coordinates. */
export interface SparklinePoint {
	/** Horizontal coordinate in SVG pixels. */
	readonly x: number
	/** Vertical coordinate in SVG pixels, or `NaN` when the source value is missing. */
	readonly y: number
	/** Original numeric value, or `NaN` when missing. */
	readonly value: number
}

/** Computed sparkline geometry for a given width, height and domain. */
export interface SparklineLayout {
	/** Positioned series points in data order. */
	readonly points: SparklinePoint[]
	/** Pixel y of the baseline (`0`, clamped into the domain). */
	readonly baselineY: number
	/** Pixel width of one bar slot (`bar` kind only; `0` for `line` and `area`). */
	readonly band: number
	/** Resolved `[min, max]` value domain. */
	readonly domain: [number, number]
}

/** Pure sparkline configuration fields read by layout and the DOM motion host. */
export interface SparklineConfigProps {
	/** Series points to plot in order. `null` values create gaps. */
	readonly data: readonly SparklineDatum[]
	/**
	 * Series geometry: filled `'area'`, `'line'`, or `'bar'`.
	 * @default 'line'
	 */
	readonly kind?: SparklineKind
	/**
	 * Curve interpolation for `'line'` and `'area'` sparklines.
	 * @default 'monotone'
	 */
	readonly curve?: SparklineCurve
	/**
	 * Fill style for `'area'` sparklines: vertical fade `'gradient'` or flat `'solid'`.
	 * @default 'gradient'
	 */
	readonly fill?: SparklineFill
	/**
	 * Peak fill opacity for `'area'` sparklines (top stop of `'gradient'`, or flat opacity of `'solid'`).
	 * @default 0.3
	 */
	readonly fillOpacity?: number
	/**
	 * Stroke and fill color (any CSS color or custom property).
	 * @default 'var(--chart-line-primary)'
	 */
	readonly color?: string
	/**
	 * Stroke width in pixels for `'line'` and `'area'` sparklines.
	 * @default 1.5
	 */
	readonly strokeWidth?: number
	/**
	 * Height of the sparkline in pixels.
	 * @default 32
	 */
	readonly height?: number
	/**
	 * Fixed width in pixels. Omit to fill the parent container and track resizes via `ResizeObserver`.
	 */
	readonly width?: number
	/**
	 * Inner plot padding in pixels, either uniform or per side.
	 * Defaults to `2` for `'bar'` and `4` for `'line'` / `'area'`.
	 */
	readonly padding?: number | Partial<SparklinePadding>
	/**
	 * Explicit `[min, max]` y-axis domain; pass `null` on either bound to auto-fit that side from `data`.
	 */
	readonly yDomain?: readonly [number | null, number | null]
	/**
	 * Gap between neighbouring bars in pixels (`kind="bar"` only).
	 * @default 2
	 */
	readonly barGap?: number
	/**
	 * Corner radius on the outer edge of each bar in pixels (`kind="bar"` only).
	 * @default 1
	 */
	readonly barRadius?: number
	/**
	 * Vertical guide line shown on hover, or `false` to hide it.
	 * @default 'dashed'
	 */
	readonly crosshair?: SparklineCrosshair
	/**
	 * Shows the active point indicator dot on hover.
	 * @default true
	 */
	readonly dot?: boolean
	/**
	 * Shows a resting dot on the last finite data point while not hovered.
	 * @default false
	 */
	readonly endDot?: boolean
	/**
	 * Dims the inactive series and highlights the hovered segment or bar.
	 * @default true
	 */
	readonly showHighlight?: boolean
	/**
	 * Opacity applied to the base series while a point is highlighted.
	 * Defaults to `0.4` for `'bar'` and `0.5` for `'line'` / `'area'`.
	 */
	readonly inactiveOpacity?: number
	/**
	 * Enables pointer scrubbing and keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`, `Escape`).
	 * @default true
	 */
	readonly interactive?: boolean
	/**
	 * Controlled hovered point index. Pass `null` for no active hover, or leave `undefined` for uncontrolled hover.
	 */
	readonly hoverIndex?: number | null
	/**
	 * Enables the initial clip-path reveal and smooth data-update interpolation.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * Duration of the initial clip-path entrance animation in milliseconds.
	 * @default 900
	 */
	readonly animationDuration?: number
	/**
	 * CSS easing for the initial entrance animation.
	 * @default 'cubic-bezier(0.85, 0, 0.15, 1)'
	 */
	readonly animationEasing?: string
	/**
	 * Duration in milliseconds for interpolating paths when `data` values change.
	 * @default 500
	 */
	readonly dataTransitionDuration?: number
	/**
	 * Springs the crosshair and dot between hovered points; set `false` for instant jumps.
	 * @default true
	 */
	readonly hoverTransition?: boolean
	/**
	 * Spring stiffness and damping for the hover guide and dot (`{ stiffness: 300, damping: 30 }` by default).
	 */
	readonly springConfig?: SparklineSpringConfig
	/**
	 * Accessible label for the sparkline SVG. Defaults to a compact summary of the point count, endpoints and percentage change.
	 */
	readonly ariaLabel?: string
}

/** Public props of `SparklineChart` (data props plus native host attributes; no children slot). */
export interface SparklineChartProps
	extends
		Omit<
			JSX.HTMLAttributes<HTMLDivElement>,
			'children' | 'class' | 'style' | 'color'
		>,
		SparklineConfigProps {
	/** Called whenever pointer or keyboard interaction changes the active index, or `null` on leave/blur/Escape. */
	readonly onHoverChange?: (index: number | null) => void
	/** Extra class name merged onto the sparkline host element. */
	readonly class?: string
	/** Inline styles merged onto the sparkline host element. */
	readonly style?: StyleInput
}

/** Reactive sparkline state passed to `SparklineShell`'s `overlay` render function. */
export interface SparklineChartState {
	/** Current data array. */
	readonly data: () => readonly SparklineDatum[]
	/** Resolved series kind (`'area'`, `'line'`, or `'bar'`). */
	readonly kind: () => SparklineKind
	/** Current chart width in pixels (fixed or measured). */
	readonly width: () => number
	/** Current chart height in pixels. */
	readonly height: () => number
	/** Current computed layout in SVG pixel coordinates. */
	readonly layout: () => SparklineLayout
	/** Currently hovered data index, or `null` at rest. */
	readonly hoveredIndex: () => number | null
	/** Datum at the hovered index, if any. */
	readonly hoveredDatum: () => SparklineDatum | undefined
	/** Laid-out point at the hovered index, if any. */
	readonly hoveredPoint: () => SparklinePoint | undefined
	/** Imperatively update the uncontrolled hover index (also invokes `onHoverChange`). */
	readonly setHoveredIndex: (index: number | null) => void
}

/** Props of `SparklineShell`, adding the optional composition `overlay` over `SparklineChartProps`. */
export interface SparklineShellProps extends SparklineChartProps {
	/** Optional overlay rendered inside the sparkline host with access to reactive chart state. */
	readonly overlay?: (chart: SparklineChartState) => JSX.Element
}
