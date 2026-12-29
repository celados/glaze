// bklit's ChartLegend (ported from bklit-tanstack-charts, MIT, migrated/charts/kit/legend/chart-legend*.tsx at 9bdabac): a list of series with a marker, label, value and optional progress bar.
// Pair `hoveredIndex` / `onHover` with a chart's `legendHover` to dim the other series on hover.
import type { JSX } from '@solidjs/web'

import { For, merge, Show } from 'solid-js'

import { cssOf, intFmt } from '../charts/kit'
import { chart as chartLook } from '../stylex/chart'

/** One entry of a `ChartLegend`. */
export interface LegendItem {
	/** Name shown for the item. */
	readonly label: string
	/** Current value of the item. */
	readonly value: number
	/** Value that counts as 100%. Drives the percentage and the progress bar; both are hidden when it is missing or zero. */
	readonly maxValue?: number
	/** Color of the marker and the progress bar. */
	readonly color: string
}

/** Props of `ChartLegend`. */
export interface ChartLegendProps {
	/** The items to list. */
	readonly items: readonly LegendItem[]
	/**
	 * Hovered item index (`null` for none). Pair it with `onHover` to share hover with a chart.
	 * @default null
	 */
	readonly hoveredIndex?: number | null
	/** Called with the item index when the pointer enters a row (or it takes focus), and `null` when it leaves. */
	readonly onHover?: (index: number | null) => void
	/**
	 * Show a progress bar under each item that has a `maxValue`.
	 * @default false
	 */
	readonly showProgress?: boolean
	/**
	 * Show the colored dot before each label.
	 * @default true
	 */
	readonly showMarker?: boolean
	/**
	 * Show each item's value.
	 * @default true
	 */
	readonly showValue?: boolean
	/**
	 * Show each item's percentage of `maxValue`.
	 * @default the value of `showProgress`
	 */
	readonly showPercentage?: boolean
	/**
	 * Formats each value.
	 * @default en-US number format, for example "1,234"
	 */
	readonly formatValue?: (value: number) => string
	/** Heading shown above the items. */
	readonly title?: string
	/** Class names added to the legend container. */
	readonly class?: string
	/** Class names added to the title, on top of the default title style. */
	readonly titleClass?: string
	/** Class names added to each row. */
	readonly itemClass?: string
	/** Class names that replace the default label text style. */
	readonly labelClass?: string
	/** Class names that replace the default value text style. */
	readonly valueClass?: string
	/**
	 * Renders a row yourself. Receives the item, its index, hover flags and its percentage of `maxValue`. When set, the `show*` options are ignored.
	 */
	readonly renderItem?: (row: {
		readonly item: LegendItem
		readonly index: number
		readonly isHovered: boolean
		readonly isFaded: boolean
		readonly percentage: number
	}) => JSX.Element
}

const PERCENT_SCALE = 100
const BUTTON_RESET = cssOf({
	border: 'none',
	color: 'inherit',
	font: 'inherit',
	margin: 0,
	textAlign: 'left',
})
const CUSTOM_BUTTON_RESET = cssOf({
	border: 'none',
	color: 'inherit',
	cursor: 'inherit',
	font: 'inherit',
	margin: 0,
	padding: 0,
	textAlign: 'left',
})

const percentOf = (item: LegendItem): number =>
	(item.maxValue ?? 0) === 0
		? 0
		: (item.value / (item.maxValue ?? 1)) * PERCENT_SCALE

const join = (...parts: readonly (string | false | undefined)[]): string =>
	parts.filter(Boolean).join(' ')

/**
 * A ready-made legend list with a marker, label, value and optional progress bar per item, driven by props.
 */
export function ChartLegend(_props: ChartLegendProps) {
	const props = merge(
		{
			hoveredIndex: null as number | null,
			showProgress: false,
			showMarker: true,
			showValue: true,
			formatValue: intFmt,
			titleClass: 'bk-text-sm bk-font-semibold',
			labelClass: 'bk-text-sm bk-font-medium',
			valueClass: 'bk-text-sm bk-tabular-nums',
		},
		_props,
	)
	// The legend sits beside the chart's host, not inside it: it carries the chart look's `--legend-*` tokens itself.
	const look = chartLook()
	const showPercentage = () => props.showPercentage ?? props.showProgress
	const row = (item: LegendItem, index: () => number) => {
		const isHovered = () => props.hoveredIndex === index()
		const isFaded = () =>
			props.hoveredIndex !== null && props.hoveredIndex !== index()
		const hover = () => props.onHover?.(index())
		const leave = () => props.onHover?.(null)
		return (
			<Show
				when={props.renderItem}
				fallback={
					<button
						class={join(
							'bk-legend-item',
							isHovered() && 'bk-legend-item-hovered',
							isFaded() && 'bk-faded',
							props.itemClass,
						)}
						data-hovered={isHovered() ? '' : undefined}
						onBlur={leave}
						onFocus={hover}
						onMouseEnter={hover}
						onMouseLeave={leave}
						style={BUTTON_RESET}
						type="button"
					>
						<Show
							when={props.showProgress && (item.maxValue ?? 0) !== 0}
							fallback={
								<div class="bk-legend-row" data-slot="legend-item">
									<Show when={props.showMarker}>
										<div
											class="bk-marker-size bk-legend-marker"
											style={cssOf({ backgroundColor: item.color })}
										/>
									</Show>
									<span
										class={join(
											'bk-legend-grow bk-legend-fg',
											props.labelClass,
										)}
									>
										{item.label}
									</span>
									<Show when={props.showValue}>
										<span class={join('bk-legend-muted-fg', props.valueClass)}>
											{props.formatValue(item.value)}
										</span>
									</Show>
								</div>
							}
						>
							<div
								class="bk-legend-progress"
								data-slot="legend-item"
								role="progressbar"
								aria-valuemin={0}
								aria-valuemax={item.maxValue}
								aria-valuenow={item.value}
								aria-label={item.label}
							>
								<Show when={props.showMarker}>
									<div
										class="bk-marker-size bk-legend-marker"
										style={cssOf({ backgroundColor: item.color })}
									/>
								</Show>
								<span class={join('bk-legend-fg', props.labelClass)}>
									{item.label}
								</span>
								<Show when={props.showValue}>
									<span class={join('bk-legend-muted-fg', props.valueClass)}>
										{props.formatValue(item.value)}
									</span>
								</Show>
								<div class="bk-legend-progress-track">
									<div
										class="bk-legend-indicator"
										style={cssOf({
											backgroundColor: item.color,
											width: `${Math.min(100, percentOf(item))}%`,
											height: '100%',
										})}
									/>
								</div>
								<Show when={showPercentage()}>
									<span class="bk-legend-progress-percent">{`${percentOf(item).toFixed(0)}%`}</span>
								</Show>
							</div>
						</Show>
					</button>
				}
			>
				{(render) => (
					<button
						data-hovered={isHovered() ? '' : undefined}
						onBlur={leave}
						onFocus={hover}
						onMouseEnter={hover}
						onMouseLeave={leave}
						style={CUSTOM_BUTTON_RESET}
						type="button"
					>
						{render()({
							index: index(),
							isFaded: isFaded(),
							isHovered: isHovered(),
							item,
							percentage: percentOf(item),
						})}
					</button>
				)}
			</Show>
		)
	}
	return (
		<div
			class={join('legend-container bk-legend', look.class, props.class)}
			data-hovered-any={props.hoveredIndex === null ? undefined : ''}
			data-slot="legend"
		>
			<Show when={(props.title ?? '').length > 0}>
				<h3 class={join('bk-legend-title', props.titleClass)}>{props.title}</h3>
			</Show>
			<For each={props.items}>{(item, index) => row(item, index)}</For>
		</div>
	)
}
