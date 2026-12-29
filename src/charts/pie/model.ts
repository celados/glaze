// Ported from bklit-tanstack-charts (MIT) migrated/charts/pie/model.tsx at 9bdabac.
// Pie public model: data types and the slice and center configs. The migration's `PieSlice` / `PieCenter` carriers and the contexts
// custom children read are not ported: a Glaze chart takes `slices` and `center` as data props (pie/pie-table.ts).
import type { JSX } from '@solidjs/web'

import type { EnterTransition } from '../../motion/chart/phase'
import type { CenterRenderProps, CenterStatFormat } from '../polar/center-shell'
import type { PieHoverEffect } from './arc'

import { CHART_PALETTE } from '../palette'

/**
 * How a hovered slice reacts: `"translate"` moves it outward, `"grow"` extends its outer radius, `"none"` leaves it in place.
 */
export type PieSliceHoverEffect = PieHoverEffect
export type PieEnterTransition = EnterTransition

// 5-entry palette: a 6-cycle would desync after index 5.
/** Default slice colours, applied in order and repeated: `--chart-1` to `--chart-5`. */
export const defaultPieColors: string[] = [...CHART_PALETTE]

/** One slice of a `PieChart`. */
export interface PieData {
	/** Display name of the slice. Shown as the label in the center while the slice is hovered. */
	readonly label: string
	/** Size of the slice. Its angle is this value's share of the sum of all values. */
	readonly value: number
	/**
	 * Slice colour, any CSS colour or `var(--...)` reference. Defaults to the `--chart-1` to `--chart-5` palette, in order.
	 */
	readonly color?: string
	/**
	 * Paint for the slice, for example `url(#patternId)` for a gradient listed in the chart's `gradients`. Takes precedence over `color`.
	 */
	readonly fill?: string
}

/** Computed geometry of one slice. */
export interface PieArcData {
	/** The `PieData` item this arc was computed from. */
	readonly data: PieData
	/** Position of the arc, matching the index in the `data` array. */
	readonly index: number
	/** Start angle in radians. */
	readonly startAngle: number
	/** End angle in radians. */
	readonly endAngle: number
	/** Padding angle in radians applied to this arc. */
	readonly padAngle: number
	/** The slice value. */
	readonly value: number
}

/** Per-slice options of a `PieChart`. */
export interface PieSliceProps {
	/** Index of the slice this entry configures, matching its position in the `data` array. */
	readonly index: number
	/**
	 * Paint override for this slice, for example `url(#patternId)` for a gradient listed in the chart's `gradients`. Takes precedence over the data item's `color` and `fill`.
	 */
	readonly fill?: string
	/**
	 * Play the entrance animation for this slice. Set `false` to draw it without animating.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * How the slice reacts when hovered: `"translate"` moves it outward, `"grow"` extends its outer radius, `"none"` leaves it in place.
	 * @default "translate"
	 */
	readonly hoverEffect?: PieSliceHoverEffect
	/**
	 * Distance in pixels for the hover effect. Defaults to the chart's `hoverOffset`.
	 * @default the chart's `hoverOffset`
	 */
	readonly hoverOffset?: number
}

/** What a pie's center `render` function receives while a slice is hovered. */
export type PieCenterRenderProps = CenterRenderProps<PieData>

/**
 * The value and label in the hole of a donut: the total, or the hovered slice's own while a slice is hovered or keyboard-focused.
 * This is how a pie reports values instead of a tooltip. Renders nothing unless the chart has a positive `innerRadius`.
 */
export interface PieCenterProps {
	/**
	 * Label shown under the total while no slice is hovered. A hovered slice shows its own label instead.
	 * @default "Total"
	 */
	readonly defaultLabel?: string
	/**
	 * Number format for the centre value, in `Intl.NumberFormat` terms (notation, currency, fraction digits and so on).
	 * @default { maximumFractionDigits: 0, notation: "standard" }
	 */
	readonly formatOptions?: CenterStatFormat
	/**
	 * Render function for custom centre content. It is called with `{ value, label, isHovered, data }` while a slice is hovered; when nothing is hovered the default total is shown.
	 */
	readonly render?: (props: PieCenterRenderProps) => JSX.Element
	/** Extra class name for the centre container. */
	readonly class?: string
	/** Class name for the value text. */
	readonly valueClass?: string
	/** Class name for the label text. */
	readonly labelClass?: string
	/** Text shown before the value, for example `"$"`. */
	readonly prefix?: string
	/** Text shown after the value, for example `"%"`. */
	readonly suffix?: string
}
