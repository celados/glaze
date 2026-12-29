// Derived from Effect UI radial-chart at faa9e205 (MIT).
import type { JSX } from '@solidjs/web'

import {
	createEffect,
	createMemo,
	createSignal,
	onSettled,
	omit,
	Show,
	untrack,
} from 'solid-js'

import type { RadialCenter, RadialChartProps } from './radial-props'

import { ChartLegend, type LegendItem } from '../../components/chart-legend'
import {
	mountRadialHost,
	type RadialFrame,
} from '../../motion/chart/radial-host'
import { chart } from '../../stylex/chart'
import { NumberFlow } from '../number-flow'
import { cssOf } from '../style'
import { radialNumberAt } from './radial-geometry'
import {
	radialScene,
	radialSeriesColor,
	type RadialScene,
} from './radial-scene'
import { radialFormat, renderRadialLayers } from './radial-view'

/** Reactive chart state passed to `RadialShell`'s `overlay` render function. */
export type RadialChartState = {
	/** The chart's ordered rows. */
	readonly data: () => RadialChartProps['data']
	/** Selected bin or ring index, or `null` when there is no selection. */
	readonly hoveredIndex: () => number | null
	/** Selected row, or `undefined` when there is no selection. */
	readonly hoveredDatum: () => RadialChartProps['data'][number] | undefined
	/** Last present bin, or the configured current bin. `-1` means there is no current bin. */
	readonly nowIndex: () => number
	/** Resolved minimum and maximum values before per-layer overrides. */
	readonly valueDomain: () => readonly [number, number]
	/** Nonfuture totals keyed by series `dataKey`. */
	readonly totals: () => Readonly<Record<string, number>>
}

/** Props accepted by the radial composition shell. */
export interface RadialShellProps extends RadialChartProps {
	/**
	 * Custom content over the plot. The callback runs once per mount as an owner scope.
	 * Read chart accessors inside JSX or a reactive condition.
	 */
	readonly overlay?: (chart: RadialChartState) => JSX.Element
}

function centerState(
	scene: RadialScene,
	config: RadialCenter,
	ariaLabel: string,
	index: number | null,
) {
	const base = Object.values(scene.totals).reduce(
		(sum, value) => sum + value,
		0,
	)
	const row = index === null ? undefined : scene.props.data[index]
	const live = scene.props.series.reduce(
		(sum, series) => sum + (radialNumberAt(row, series.dataKey) ?? 0),
		0,
	)
	const dataKey = config.dataKey
	const configured = dataKey === undefined ? null : radialNumberAt(row, dataKey)
	const comparison =
		config.comparisonDataKey === undefined
			? null
			: radialNumberAt(row, config.comparisonDataKey)
	const value =
		index === null
			? (config.value ??
				(dataKey === undefined ? base : (scene.totals[dataKey] ?? base)))
			: (configured ?? comparison ?? live)
	const fmt = config.unit ?? 'number'
	const delta =
		configured !== null && comparison !== null ? configured - comparison : null
	const detailValue =
		config.detailValueKey === undefined
			? null
			: radialNumberAt(row, config.detailValueKey)
	const detailTotal =
		config.detailTotalKey === undefined
			? null
			: radialNumberAt(row, config.detailTotalKey)
	return {
		value,
		prefix: config.prefix ?? '',
		suffix:
			config.suffix ??
			(fmt === 'percent' ? '%' : fmt === 'temperature' ? '°F' : ''),
		format: {
			...(fmt === 'compact' ? { notation: 'compact' as const } : {}),
			maximumFractionDigits: fmt === 'temperature' ? 1 : 0,
		},
		label:
			index === null
				? (config.defaultLabel ?? ariaLabel)
				: (config.hoverLabelPrefix ?? '') +
					String(
						config.labelDataKey === undefined
							? scene.label(index)
							: (row?.[config.labelDataKey] ?? scene.label(index)),
					) +
					(config.hoverLabelSuffix ?? ''),
		detail:
			delta === null
				? detailValue !== null && detailTotal !== null
					? radialFormat(detailValue) +
						' of ' +
						radialFormat(detailTotal) +
						(config.detailSuffix ?? '')
					: config.detail
				: (delta < 0 ? '−' : '+') +
					radialFormat(Math.abs(delta)) +
					' ' +
					(config.comparisonLabel ?? 'vs yesterday'),
		color:
			delta === null
				? 'var(--muted-foreground)'
				: delta < 0
					? 'var(--chart-negative)'
					: 'var(--chart-positive)',
	}
}
function Center(props: {
	scene: RadialScene
	config: RadialCenter
	ariaLabel: string
	index: number | null
}) {
	const state = createMemo(() =>
		centerState(props.scene, props.config, props.ariaLabel, props.index),
	)
	return (
		<div
			data-radial-center=""
			class="gc-radial-center"
			style={cssOf({
				left: `${(-props.scene.viewBox.x / props.scene.viewBox.width) * 100}%`,
				top: `${(-props.scene.viewBox.y / props.scene.viewBox.height) * 100}%`,
				width: `${((2 * props.scene.layout.center * props.scene.radius) / props.scene.viewBox.width) * 100}%`,
				transform: props.scene.angular
					? 'translate(-50%, -92%)'
					: 'translate(-50%, -50%)',
			})}
		>
			<div class="gc-radial-stat">
				<span class="gc-radial-value">
					<NumberFlow
						value={state().value}
						format={state().format}
						prefix={state().prefix}
						suffix={state().suffix}
						willChange
						isolate
						accessible
					/>
				</span>
				<span class="gc-radial-label">{state().label}</span>
			</div>
			<Show when={state().detail}>
				<span class="gc-radial-detail" style={{ color: state().color }}>
					{state().detail}
				</span>
			</Show>
		</div>
	)
}

/** Responsive radial SVG shell with scoped entrance, hover, keyboard and legend motion. */
export function RadialShell(props: RadialShellProps) {
	const rest = omit(
		props,
		'ariaLabel',
		'data',
		'series',
		'layers',
		'xDataKey',
		'angleType',
		'orientation',
		'startAngle',
		'endAngle',
		'fitArc',
		'trackNow',
		'nowIndex',
		'maxValue',
		'minValue',
		'valueKeys',
		'niceValues',
		'ringGap',
		'maxWidth',
		'animate',
		'hoveredIndex',
		'layout',
		'center',
		'legend',
		'onHoverChange',
		'overlay',
		'class',
		'style',
		'ref',
	)
	const look = chart()
	const [localHover, setHover] = createSignal<number | null>(null)
	const [localSeries, setSeries] = createSignal<number | null>(null)
	const hover = createMemo(() => {
		const controlled = props.hoveredIndex
		const index = controlled === undefined ? localHover() : controlled
		return index !== null &&
			Number.isInteger(index) &&
			index >= 0 &&
			index < props.data.length
			? index
			: null
	})
	const series = createMemo(() => {
		if (props.legend === undefined) return null
		const index = localSeries()
		return index !== null && index < props.series.length ? index : null
	})
	const scene = createMemo(() => radialScene(props))
	// Seed the SSR and first-paint transform. The motion host owns subsequent angles.
	const initialAngle = untrack(() => {
		const s = scene()
		const index = hover()
		return index === null ? s.binStart(s.now + 1) : s.binAngle(index)
	})
	const artwork = createMemo(() =>
		renderRadialLayers(scene(), props.layers, props.id, initialAngle),
	)
	const box = () => scene().viewBox
	const frame = createMemo((): RadialFrame => {
		const s = scene()
		return {
			start: s.start,
			end: s.end,
			count: s.count,
			inner: s.inner,
			outer: s.outer,
			hitInner: s.angular ? s.inner : s.radius * s.layout.tickInner,
			hitOuter: s.angular ? s.outer : s.radius,
			angular: s.angular,
			full: s.full,
			now: s.now,
			animate: props.animate !== false,
			hover: hover(),
			series: series(),
		}
	})
	let host: HTMLDivElement | undefined
	let controller: ReturnType<typeof mountRadialHost> | undefined
	onSettled(() => {
		if (!host) return
		controller = mountRadialHost(host, untrack(frame), (index) => {
			setHover(index)
			props.onHoverChange?.(index)
		})
		return () => {
			controller?.destroy()
			controller = undefined
		}
	})
	createEffect(
		() => ({ frame: frame(), artwork: artwork() }),
		(next, previous) => {
			if (previous === undefined) return
			controller?.update(next.frame, next.artwork !== previous.artwork)
		},
	)
	const state: RadialChartState = {
		data: () => props.data,
		hoveredIndex: hover,
		hoveredDatum: () => {
			const index = hover()
			return index === null ? undefined : props.data[index]
		},
		nowIndex: () => scene().now,
		valueDomain: () => scene().domain,
		totals: () => scene().totals,
	}
	const items = createMemo<readonly LegendItem[]>((previous) =>
		props.series.map((s, i) => {
			const label = s.label ?? s.dataKey
			const color = radialSeriesColor(s, i)
			const value = scene().totals[s.dataKey] ?? 0
			const item = previous?.[i]
			return item?.label === label &&
				item.color === color &&
				item.value === value
				? item
				: { label, color, value }
		}),
	)
	return (
		<div
			{...rest}
			ref={(el) => {
				host = el
				if (typeof props.ref === 'function') props.ref(el)
			}}
			class={['gc-radial', look.class, props.class]}
			style={{
				...cssOf(props.style),
				'max-width': `${props.maxWidth ?? 640}px`,
			}}
			data-gc-radial={props.id}
			data-radial-hover={hover() === null ? undefined : String(hover())}
		>
			<div class="gc-radial-plot">
				<svg
					role="img"
					aria-label={props.ariaLabel}
					tabindex="0"
					viewBox={`${box().x} ${box().y} ${box().width} ${box().height}`}
					data-radial-svg=""
					class="gc-radial-svg"
				>
					{artwork()}
				</svg>
				<Show when={props.center}>
					{(config) => (
						<Center
							scene={scene()}
							config={config()}
							ariaLabel={props.ariaLabel}
							index={hover()}
						/>
					)}
				</Show>
				<Show when={props.overlay} keyed>
					{(render) => render(state)}
				</Show>
			</div>
			<Show when={props.legend}>
				<ChartLegend
					items={items()}
					hoveredIndex={series()}
					onHover={setSeries}
					showProgress={false}
					showPercentage={false}
					showValue={props.legend?.showValues !== false}
					formatValue={(value) =>
						radialFormat(value) + (props.legend?.suffix ?? '')
					}
					class="gc-radial-legend"
				/>
			</Show>
		</div>
	)
}
