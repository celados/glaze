import type { JSX } from '@solidjs/web'
import type {
	ChartHostOptions,
	ChartPoint,
	ChartRenderer,
	ChartRendererHostOptions,
	ChartRendererRenderContext,
	ChartTooltipBodyContext,
	ChartTooltipBodyTarget,
	ChartValue,
	DomChartDefinition,
	UniversalChartRenderer,
} from '@tanstack/charts'

import { Portal } from '@solidjs/web'
import { createChartRendererAdapter, renderChartSvg } from '@tanstack/charts'
import { createSvgChartRenderer } from '@tanstack/charts/svg/renderer'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	omit,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

// `@celados/glaze/primitives/chart`: the sole `@tanstack/charts` seam in `src/`.
// Re-exports TanStack Charts' declarative primitives (`defineChart`, marks,
// scales, layouts, `motion`) and provides Glaze's Solid 2 `<Chart />` host
// over `createChartRendererAdapter`.
//
// Unstyled: no StyleX, no tokens, no motion defaults. The look is
// `@celados/glaze/stylex/chart` with `@celados/glaze/chart.css`.

export {
	areaX,
	areaY,
	barX,
	barY,
	cell,
	createChartRendererAdapter,
	createChartScene,
	crosshair,
	d3Curve,
	defaultChartTheme,
	defineChart,
	dot,
	group,
	lineX,
	lineY,
	link,
	rect,
	renderChartSvg,
	ruleX,
	ruleY,
	stack,
	text,
} from '@tanstack/charts'
export { motion as chartMotionRenderer, stagger } from '@tanstack/charts/motion'
export {
	angleGrid,
	pie,
	polar,
	radialArc,
	radialArea,
	radialBarAngle,
	radialBarRadius,
	radialDot,
	radialGrid,
	radialLine,
	radialRule,
	radialText,
} from '@tanstack/charts/polar'
export type {
	PieDatum,
	PieOptions,
	PolarLength,
	PolarOptions,
	RadialArcOptions,
} from '@tanstack/charts/polar'
export { scaleBand } from '@tanstack/charts/scales/band'
export { scaleLinear } from '@tanstack/charts/scales/linear'
export { scaleOrdinal } from '@tanstack/charts/scales/ordinal'
export { scalePoint } from '@tanstack/charts/scales/point'
export { tooltip } from '@tanstack/charts/tooltip'
export type {
	ChartMotionContext,
	ChartMotionDefinition,
	ChartMotionOptions,
	ChartMotionSpringTransition,
	ChartMotionTransition,
	ChartMotionTweenTransition,
} from '@tanstack/charts/motion'
export type {
	AreaYOptions,
	BarXOptions,
	BarYOptions,
	ChartAxisOptions,
	ChartCurve,
	ChartDefinition,
	ChartGradient,
	ChartLinearGradient,
	ChartMargin,
	ChartMark,
	ChartPoint,
	ChartRenderer,
	ChartScene,
	ChartTheme,
	ChartTooltipBodyContext,
	ChartTooltipOptions,
	ChartValue,
	CrosshairOptions,
	DomChartDefinition,
	LineYOptions,
	UniversalChartRenderer,
} from '@tanstack/charts'

export interface ChartTooltipBodyRenderContext<
	TDatum = unknown,
	TXValue extends ChartValue = ChartValue,
	TYValue extends ChartValue = ChartValue,
> extends ChartTooltipBodyContext<TDatum, TXValue, TYValue> {
	defaultBody: JSX.Element
}

export type ChartProps<
	TDatum = unknown,
	TXValue extends ChartValue = ChartValue,
	TYValue extends ChartValue = ChartValue,
> = Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> &
	Omit<ChartHostOptions<TDatum, TXValue, TYValue>, 'onRender' | 'renderSvg'> & {
		/** Custom renderer (e.g. `chartMotionRenderer(...)`). Defaults to SVG. */
		renderer?:
			| ChartRenderer<NoInfer<TDatum>, NoInfer<TXValue>, NoInfer<TYValue>>
			| UniversalChartRenderer
		/** Custom SVG serializer when using the default SVG renderer. */
		renderSvg?: ChartHostOptions<TDatum, TXValue, TYValue>['renderSvg']
		/** Called after each rendered scene. */
		onRender?: (
			context: ChartRendererRenderContext<TDatum, TXValue, TYValue>,
		) => void
		/** Custom Solid tooltip body, portaled into TanStack's tooltip container. */
		renderTooltipBody?: (
			context: ChartTooltipBodyRenderContext<TDatum, TXValue, TYValue>,
		) => JSX.Element
		/** Custom equality for tooltip body updates: when true, the previous target is kept without re-rendering the body. */
		tooltipEqual?: (
			a: ChartTooltipBodyTarget<TDatum, TXValue, TYValue>,
			b: ChartTooltipBodyTarget<TDatum, TXValue, TYValue>,
		) => boolean
	}

const DEFAULT_SWATCH_STYLE: JSX.CSSProperties = {
	display: 'block',
	width: '0.55rem',
	height: '0.55rem',
	'border-radius': '0.15rem',
	'box-shadow': 'inset 0 0 0 1px rgb(0 0 0/.12)',
}
const DEFAULT_TITLE_STYLE: JSX.CSSProperties = {
	display: 'flex',
	'align-items': 'center',
	gap: '0.4rem',
	'font-weight': 650,
}
const DEFAULT_TITLE_WITH_ROWS_STYLE: JSX.CSSProperties = {
	...DEFAULT_TITLE_STYLE,
	'margin-bottom': '0.3rem',
}
const DEFAULT_TITLE_ALONE_STYLE: JSX.CSSProperties = {
	...DEFAULT_TITLE_STYLE,
	'margin-bottom': 0,
}
const DEFAULT_ROW_STYLE: JSX.CSSProperties = {
	display: 'grid',
	'grid-template-columns': '0.55rem minmax(0,1fr) auto',
	'align-items': 'center',
	'column-gap': '0.4rem',
}
const DEFAULT_ACTIVE_ROW_STYLE: JSX.CSSProperties = {
	...DEFAULT_ROW_STYLE,
	'font-weight': 'var(--ts-chart-tooltip-active-row-font-weight, 700)',
	background:
		'var(--ts-chart-tooltip-active-row-background, color-mix(in srgb, currentColor 12%, transparent))',
	'border-radius': 'var(--ts-chart-tooltip-active-row-border-radius, .2rem)',
	'box-shadow':
		'var(--ts-chart-tooltip-active-row-shadow, 0 0 0 2px color-mix(in srgb, currentColor 12%, transparent))',
}
const DEFAULT_VALUE_STYLE: JSX.CSSProperties = {
	'text-align': 'right',
	'font-variant-numeric': 'tabular-nums',
	'white-space': 'nowrap',
}

function DefaultTooltipBody(props: {
	content: ChartTooltipBodyContext['content']
}) {
	return (
		<Show
			when={typeof props.content !== 'string'}
			fallback={<span>{props.content as string}</span>}
		>
			{(() => {
				const structured = () =>
					props.content as Exclude<ChartTooltipBodyContext['content'], string>
				const hasRows = () => structured().rows.length > 0
				return (
					<>
						<Show when={structured().title}>
							<div
								class="ts-chart-tooltip__title"
								style={
									hasRows()
										? DEFAULT_TITLE_WITH_ROWS_STYLE
										: DEFAULT_TITLE_ALONE_STYLE
								}
							>
								<Show when={structured().color}>
									<span
										class="ts-chart-tooltip__swatch"
										aria-hidden="true"
										style={{
											...DEFAULT_SWATCH_STYLE,
											background: structured().color,
										}}
									/>
								</Show>
								{structured().title}
							</div>
						</Show>
						<Show when={hasRows()}>
							<div aria-hidden="true" class="ts-chart-tooltip__rows">
								<For each={structured().rows} keyed={false}>
									{(row) => (
										<div
											class="ts-chart-tooltip__row"
											data-active={String(row().active === true)}
											style={
												row().active === true
													? DEFAULT_ACTIVE_ROW_STYLE
													: DEFAULT_ROW_STYLE
											}
										>
											<Show when={row().color} fallback={<span />}>
												<span
													class="ts-chart-tooltip__swatch"
													aria-hidden="true"
													style={{
														...DEFAULT_SWATCH_STYLE,
														background: row().color,
													}}
												/>
											</Show>
											<span>{row().label}</span>
											<span
												class="ts-chart-tooltip__value"
												style={DEFAULT_VALUE_STYLE}
											>
												{row().value}
											</span>
										</div>
									)}
								</For>
							</div>
						</Show>
					</>
				)
			})()}
		</Show>
	)
}

/**
 * Unstyled Solid 2 host for a `@tanstack/charts` definition.
 * Renders deterministic SSR SVG via `adapter.prerender()` and mounts the
 * interactive renderer on the client via `onSettled`.
 */
export function Chart<
	TDatum = unknown,
	TXValue extends ChartValue = ChartValue,
	TYValue extends ChartValue = ChartValue,
>(props: ChartProps<TDatum, TXValue, TYValue>) {
	const hostAttrs = omit(
		props,
		'definition',
		'renderer',
		'renderSvg',
		'renderTooltipBody',
		'tooltipEqual',
		'width',
		'height',
		'initialWidth',
		'aspectRatio',
		'idPrefix',
		'ariaLabel',
		'ariaDescription',
		'tabIndex',
		'onFocusChange',
		'onFocusGroupChange',
		'onSelect',
		'onRender',
		'measureText',
		'class',
		'style',
	)

	const uniqueId = `ts-chart-${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const resolvedRenderer = createMemo<ChartRenderer<TDatum, TXValue, TYValue>>(
		() =>
			(props.renderer as ChartRenderer<TDatum, TXValue, TYValue> | undefined) ??
			createSvgChartRenderer<TDatum, TXValue, TYValue>(
				props.renderSvg ?? renderChartSvg,
			),
	)

	const [tooltipTarget, setTooltipTarget] = createSignal<ChartTooltipBodyTarget<
		TDatum,
		TXValue,
		TYValue
	> | null>(null)

	let disposed = false

	const buildHostOptions = (): ChartRendererHostOptions<
		TDatum,
		TXValue,
		TYValue
	> => ({
		definition: props.definition as DomChartDefinition<
			TDatum,
			TXValue,
			TYValue
		>,
		renderer: resolvedRenderer(),
		width: props.width,
		height: props.height,
		initialWidth: props.initialWidth,
		aspectRatio: props.aspectRatio,
		idPrefix: props.idPrefix ?? uniqueId,
		ariaLabel: props.ariaLabel,
		ariaDescription: props.ariaDescription,
		tabIndex: props.tabIndex,
		measureText: props.measureText,
		onFocusChange: props.onFocusChange
			? (point: ChartPoint<TDatum, TXValue, TYValue> | null) => {
					if (!disposed) props.onFocusChange?.(point)
				}
			: undefined,
		onFocusGroupChange: props.onFocusGroupChange
			? (points: readonly ChartPoint<TDatum, TXValue, TYValue>[]) => {
					if (!disposed) props.onFocusGroupChange?.(points)
				}
			: undefined,
		onSelect: props.onSelect
			? (point: ChartPoint<TDatum, TXValue, TYValue> | null) => {
					if (!disposed) props.onSelect?.(point)
				}
			: undefined,
		onRender: props.onRender
			? (context: ChartRendererRenderContext<TDatum, TXValue, TYValue>) => {
					if (!disposed) props.onRender?.(context)
				}
			: undefined,
		onTooltipBodyChange: props.renderTooltipBody
			? (
					target: ChartTooltipBodyTarget<
						NoInfer<TDatum>,
						NoInfer<TXValue>,
						NoInfer<TYValue>
					> | null,
				) => {
					if (!disposed) {
						const next = target as ChartTooltipBodyTarget<
							TDatum,
							TXValue,
							TYValue
						> | null
						setTooltipTarget((prev) =>
							prev === next ||
							(prev !== null &&
								next !== null &&
								props.tooltipEqual?.(next, prev) === true)
								? prev
								: next,
						)
					}
				}
			: undefined,
	})

	const adapter = createChartRendererAdapter(untrack(buildHostOptions))
	const prerenderHtml = adapter.prerender()

	let surfaceEl: HTMLDivElement | undefined

	onSettled(() => {
		if (surfaceEl) adapter.mount(surfaceEl)
		return () => {
			disposed = true
			adapter.destroy()
		}
	})

	createEffect(
		() => buildHostOptions(),
		(next) => {
			if (!disposed) adapter.update(next)
		},
	)

	const validAspectRatio = () =>
		typeof props.aspectRatio === 'number' &&
		Number.isFinite(props.aspectRatio) &&
		props.aspectRatio > 0
			? props.aspectRatio
			: undefined

	const hostStyle = (): JSX.CSSProperties => {
		const ratio = validAspectRatio()
		const base: JSX.CSSProperties = {
			position: 'relative',
			width: props.width === undefined ? '100%' : `${props.width}px`,
			height:
				props.height === undefined
					? ratio === undefined
						? '320px'
						: undefined
					: `${props.height}px`,
			'aspect-ratio':
				props.height === undefined ? ratio?.toString() : undefined,
		}
		if (typeof props.style === 'object' && props.style !== null)
			return { ...base, ...props.style }
		return base
	}

	const hostClass = () =>
		props.class ? `ts-chart-host ${props.class}` : 'ts-chart-host'

	return (
		<>
			<div {...hostAttrs} class={hostClass()} style={hostStyle()}>
				<div
					ref={(el) => {
						surfaceEl = el
					}}
					class="ts-chart-surface"
					style={{ width: '100%', height: '100%' }}
					// oxlint-disable-next-line solid/no-innerhtml -- deterministic SSR SVG from TanStack Charts adapter.prerender()
					innerHTML={prerenderHtml}
				/>
			</div>
			<Show when={props.renderTooltipBody}>
				{(renderBody) => (
					<Show when={tooltipTarget()}>
						{(target) => (
							<Portal mount={target().element}>
								{renderBody()({
									get primaryPoint() {
										return target().primaryPoint
									},
									get points() {
										return target().points
									},
									get content() {
										return target().content
									},
									defaultBody: (
										<DefaultTooltipBody content={target().content} />
									),
									get pinned() {
										return target().pinned
									},
									get dismiss() {
										return target().dismiss
									},
								})}
							</Portal>
						)}
					</Show>
				)}
			</Show>
		</>
	)
}
