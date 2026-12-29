// bklit's ChartBrushLayout (ported from bklit-tanstack-charts, MIT, migrated/charts/kit/brush.tsx at 9bdabac): a main chart above a brush strip, and the brushed range between them.
import type { JSX } from '@solidjs/web'

import { createMemo, createSignal } from 'solid-js'

import type { ChartBrushSelection } from '../charts/cartesian'

export type { ChartBrushSelection } from '../charts/cartesian'

/** What `ChartBrushLayout` passes to its `children` and `brushStrip` render functions. Read the fields inside JSX props so they stay live. */
export interface ChartBrushLayoutState {
	/** Visible x range for the main chart. `undefined` shows everything (when `enabled` is false). */
	readonly xDomain: [Date, Date] | undefined
	/** Number of rows in the full data, for charts that size columns against it. `undefined` when `enabled` is false. */
	readonly xDomainSlotCount: number | undefined
	/** The current brushed range. It starts as the full data extent. */
	readonly brushSelection: ChartBrushSelection | null
	/** Pass this to the strip's `brush.onSelectionChange`. Clearing the selection (`null`) resets to the full extent. */
	readonly onBrushSelectionChange: (
		selection: ChartBrushSelection | null,
	) => void
}

/** Props of `ChartBrushLayout`. */
export interface ChartBrushLayoutProps {
	/** The full dataset. The brushed range starts as its extent and resets when this changes. */
	readonly data: readonly Record<string, unknown>[]
	/**
	 * Key of the date field in each row.
	 * @default "date"
	 */
	readonly xDataKey?: string
	/** Extends the brushable range past the last data point to this date. */
	readonly xExtentMax?: Date
	/** Turn the brush on. When false, the main chart shows all data and the strip is not rendered. */
	readonly enabled: boolean
	/** Height of the brush strip in px. */
	readonly height: number
	/**
	 * Pack the main chart and strip tightly at the top instead of stretching the main chart to fill the height.
	 * @default false
	 */
	readonly fitMainContent?: boolean
	/** Class names added to the layout container. */
	readonly class?: string
	/** Render function for the main chart. Receives the layout state. */
	readonly children: (layout: ChartBrushLayoutState) => JSX.Element
	/** Render function for the brush strip, shown below the main chart when `enabled`. Receives the layout state. */
	readonly brushStrip?: (layout: ChartBrushLayoutState) => JSX.Element
}

const toTime = (value: unknown): number => {
	if (value instanceof Date) return value.getTime()
	if (typeof value === 'number') return value
	return new Date(String(value)).getTime()
}

// Full data extent, optionally stretched to `xExtentMax`.
const resolveExtent = (
	data: readonly Record<string, unknown>[],
	xDataKey: string,
	xExtentMax: Date | undefined,
): [Date, Date] | null => {
	let min = Number.POSITIVE_INFINITY
	let max = Number.NEGATIVE_INFINITY
	for (const row of data) {
		const time = toTime(row[xDataKey])
		if (Number.isFinite(time)) {
			min = Math.min(min, time)
			max = Math.max(max, time)
		}
	}
	if (min === Number.POSITIVE_INFINITY) return null
	const end =
		xExtentMax && xExtentMax.getTime() > max ? xExtentMax.getTime() : max
	return [new Date(min), new Date(end)]
}

/**
 * Lays out a main chart above a brush strip and holds the brushed range. Render the main chart in `children` with `layout.xDomain` and `layout.xDomainSlotCount`, and the brush strip (a chart with a `brush` prop) in `brushStrip`.
 */
export function ChartBrushLayout(props: ChartBrushLayoutProps) {
	const fullExtent = createMemo(
		() => resolveExtent(props.data, props.xDataKey ?? 'date', props.xExtentMax),
		{
			equals: (a, b) =>
				a?.[0].getTime() === b?.[0].getTime() &&
				a?.[1].getTime() === b?.[1].getTime(),
		},
	)
	// A dataset swap resets the selection back to the full extent; null (a zero-width drag) does too.
	const [selection, setSelection] = createSignal<ChartBrushSelection | null>(
		() => {
			const extent = fullExtent()
			return extent ? { start: extent[0], end: extent[1] } : null
		},
	)
	const layout: ChartBrushLayoutState = {
		get brushSelection() {
			return selection()
		},
		onBrushSelectionChange: (next) => {
			const extent = fullExtent()
			const target =
				next ?? (extent ? { start: extent[0], end: extent[1] } : null)
			if (target) setSelection(target)
		},
		get xDomain() {
			const range = selection()
			return props.enabled && range
				? ([range.start, range.end] as [Date, Date])
				: undefined
		},
		get xDomainSlotCount() {
			return props.enabled ? props.data.length : undefined
		},
	}
	return (
		<div
			class={['bk-brush', props.fitMainContent && 'bk-brush-fit', props.class]}
		>
			<div
				class={
					props.fitMainContent
						? 'bk-brush-main bk-brush-main-fit'
						: 'bk-brush-main'
				}
			>
				{props.children(layout)}
			</div>
			{props.enabled && props.brushStrip ? (
				<div class="bk-brush-strip" style={{ height: `${props.height}px` }}>
					{props.brushStrip(layout)}
				</div>
			) : null}
		</div>
	)
}
