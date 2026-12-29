// Ported from bklit-tanstack-charts (MIT) migrated/charts/ring/model.tsx at 9bdabac.
// Ring public model: data types, the ring and center configs, default colors. The migration's `Ring` / `RingCenter` carriers, the contexts custom children read
// and the child classification are not ported: a Glaze chart takes `rings` and `center` as data props (ring/ring-table.ts).
import type { JSX } from '@solidjs/web'

import type { EnterTransition } from '../../motion/chart/phase'
import type { CenterRenderProps, CenterStatFormat } from '../polar/center-shell'

import { CHART_PALETTE } from '../palette'

export type RingEnterTransition = EnterTransition
/** Shape of a ring's leading end: `"round"` rounds it, `"butt"` cuts it square. */
export type RingLineCap = 'round' | 'butt'

// Default per-ring colors, in bklit order.
/** Default ring colours, applied in order and repeated: `--chart-1` to `--chart-5`. */
export const defaultRingColors: string[] = [...CHART_PALETTE]

/** One ring of a `RingChart`. */
export interface RingData {
	/** Display name of the ring. Shown as the label in the center while the ring is hovered. */
	readonly label: string
	/** Current value of the ring. */
	readonly value: number
	/** Value at which the ring is full. The ring fills `value / maxValue`, limited to 0 to 1. */
	readonly maxValue: number
	/**
	 * Ring colour, any CSS colour or `var(--...)` reference. Defaults to the `--chart-1` to `--chart-5` palette, in order.
	 */
	readonly color?: string
}

/** Per-ring options of a `RingChart`. */
export interface RingProps {
	/** Index of the ring this entry configures, matching its position in the `data` array. */
	readonly index: number
	/** Colour override for this ring. Takes precedence over the data item's `color`. */
	readonly color?: string
	/**
	 * Play the entrance animation for this ring. Set `false` to draw it without animating.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * Shape of the ring's leading end: `"round"` or `"butt"` (square).
	 * @default "round"
	 */
	readonly lineCap?: RingLineCap
}

/** What a ring chart's center `render` function receives while a ring is hovered. */
export type RingCenterRenderProps = CenterRenderProps<RingData>

/**
 * The sum of all ring values in the middle of the rings, and the hovered ring's value and label while a ring is hovered or keyboard-focused. This is how rings report values instead of a tooltip.
 */
export interface RingCenterProps {
	/**
	 * Label shown under the total while no ring is hovered. A hovered ring shows its own label instead.
	 * @default "Total"
	 */
	readonly defaultLabel?: string
	/**
	 * Number format for the centre value, in `Intl.NumberFormat` terms (notation, currency, fraction digits and so on).
	 * @default { maximumFractionDigits: 0, notation: "standard" }
	 */
	readonly formatOptions?: CenterStatFormat
	/**
	 * Render function for custom centre content. It is called with `{ value, label, isHovered, data }` while a ring is hovered; when nothing is hovered the default total is shown.
	 */
	readonly render?: (props: RingCenterRenderProps) => JSX.Element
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

export interface RingChildConfig {
	readonly index: number
	readonly color?: string
	readonly animate: boolean
	readonly lineCap: RingLineCap
}
