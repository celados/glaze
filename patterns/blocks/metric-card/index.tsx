/* @license Derived from Effect UI's KPI metric card demo (MIT, Poggen/fluid-effect-ui at faa9e205). */
import {
	SparklineChart,
	type SparklineChartProps,
	type SparklineDatum,
} from '@celados/glaze/sparkline-chart'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, Show } from 'solid-js'

import { metricCardStyles as s } from './styles'

const compactFormatter = new Intl.NumberFormat('en', {
	notation: 'compact',
	maximumFractionDigits: 1,
})

export interface MetricCardProps {
	/** Metric title shown in the card header. */
	readonly label: string
	/** Series points plotted by the embedded `SparklineChart`. */
	readonly data: readonly SparklineDatum[]
	/** Sparkline geometry (`'area'`, `'line'`, or `'bar'`). */
	readonly kind?: SparklineChartProps['kind']
	/** Stroke and fill color token or CSS color. */
	readonly color?: string
	/** Sparkline height in pixels (default `40`). */
	readonly height?: number
	/** Show a resting dot on the last point when not hovered. */
	readonly endDot?: boolean
	/** Vertical hover guide style, or `false` to hide. */
	readonly crosshair?: SparklineChartProps['crosshair']
	/** Curve interpolation for `'line'` and `'area'` sparklines. */
	readonly curve?: SparklineChartProps['curve']
	/** Area fill style (`'gradient'` or `'solid'`). */
	readonly fill?: SparklineChartProps['fill']
	/** Explicit `[min, max]` y-axis domain. */
	readonly yDomain?: SparklineChartProps['yDomain']
	/** Enable or disable spring transitions on hover. */
	readonly hoverTransition?: boolean
	/** Custom spring stiffness/damping for the hover guide and dot. */
	readonly springConfig?: SparklineChartProps['springConfig']
	/** Controlled hover index for synchronizing multiple metric cards. */
	readonly hoverIndex?: number | null
	/** Called when the hovered point changes. */
	readonly onHoverChange?: (index: number | null) => void
	/** Value formatter; defaults to compact notation (e.g. `4.2K`). */
	readonly formatValue?: (value: number) => string
	/** Optional baseline value for computing the percentage delta; defaults to the first finite datum. */
	readonly baseline?: number
}

/**
 * KPI metric card pairing a title, period label, formatted headline value, percentage delta,
 * and an interactive `SparklineChart`. Scrubbing or navigating the sparkline updates the
 * displayed value, period label, and delta live.
 */
export function MetricCard(props: MetricCardProps) {
	const [localIndex, setLocalIndex] = createSignal<number | null>(null)
	const activeIndex = createMemo(() =>
		props.hoverIndex === undefined ? localIndex() : props.hoverIndex,
	)

	const handleHoverChange = (index: number | null) => {
		setLocalIndex(index)
		props.onHoverChange?.(index)
	}

	const activeDatum = createMemo(() => {
		const idx = activeIndex()
		if (idx !== null && props.data[idx] !== undefined) return props.data[idx]
		return props.data.findLast(
			(d) => d.value !== null && Number.isFinite(d.value),
		)
	})

	const baselineValue = createMemo(() => {
		if (props.baseline !== undefined) return props.baseline
		const first = props.data.find(
			(d) => d.value !== null && Number.isFinite(d.value),
		)
		return first?.value ?? 0
	})

	const changePercent = createMemo<number | null>(() => {
		const shown = activeDatum()?.value
		const base = baselineValue()
		if (shown == null || !Number.isFinite(shown) || base === 0) return null
		return ((shown - base) / Math.abs(base)) * 100
	})

	const formattedValue = createMemo(() => {
		const val = activeDatum()?.value
		if (val == null || !Number.isFinite(val)) return '—'
		return props.formatValue
			? props.formatValue(val)
			: compactFormatter.format(val)
	})

	return (
		<div {...stylex.attrs(s.card)}>
			<div {...stylex.attrs(s.header)}>
				<span>{props.label}</span>
				<span {...stylex.attrs(s.period)}>{activeDatum()?.label ?? ''}</span>
			</div>
			<div {...stylex.attrs(s.valueRow)}>
				<span {...stylex.attrs(s.value)}>{formattedValue()}</span>
				<Show when={changePercent() !== null}>
					<span
						{...stylex.attrs(
							s.delta,
							(changePercent() ?? 0) >= 0 ? s.deltaPositive : s.deltaNegative,
						)}
					>
						{`${(changePercent() ?? 0) >= 0 ? '↑ ' : '↓ '}${Math.abs(changePercent() ?? 0).toFixed(1)}%`}
					</span>
				</Show>
			</div>
			<SparklineChart
				ariaLabel={props.label}
				data={props.data}
				kind={props.kind ?? 'area'}
				color={props.color}
				height={props.height ?? 40}
				endDot={props.endDot}
				crosshair={props.crosshair}
				curve={props.curve}
				fill={props.fill}
				yDomain={props.yDomain}
				hoverTransition={props.hoverTransition}
				springConfig={props.springConfig}
				hoverIndex={props.hoverIndex}
				onHoverChange={handleHoverChange}
			/>
		</div>
	)
}
