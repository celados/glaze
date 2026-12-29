import { UiSchema } from '@effect/ui'
import { BrowserHost, Html } from '@effect/ui/html'
import { Effect, Layer, Schema } from 'effect'

import { BarChart, ComposedChart } from '../../effect-ui/charts/bar-composed.ts'
import { RadialChart } from '../../effect-ui/charts/radial-chart.ts'
import {
	Sparkline,
	type SparklineDatum,
	type SparklineProps,
} from '../../effect-ui/charts/sparkline.ts'
import { ChartStatFlow } from '../../effect-ui/charts/stat-flow.ts'
import { TimeSeriesChart } from '../../effect-ui/charts/time-series.ts'
import {
	composedGuideRows,
	composedGuideOptions,
	isLineGuideScenario,
	lineGuideScenarios,
	guideOptions,
	guideRows,
	barGuideOptions,
	barGuideRows,
} from './fixtures/guides.ts'
import { installRadialOracle } from './fixtures/radial-contract.ts'
import { radialControlledSelection, radialFixtures } from './fixtures/radial.ts'
import {
	sparklineOrders,
	sparklineOrdersUpdated,
	sparklineRevenue,
	sparklineRevenueUpdated,
	sparklineSyncedOrders,
	sparklineVisitors,
	sparklineVisitorsUpdated,
} from './fixtures/sparkline.ts'
import {
	initialRequests,
	updatedRequests,
	profitLossRows,
	profitLossGrid,
} from './fixtures/stat-and-profit.ts'

import '../../effect-ui/charts/renderer.css'
import './styles.css'

type CaseSpec = {
	base: SparklineProps
	updated?: SparklineDatum[]
	resizable?: boolean
	initialHover?: number
}

const CASES: Record<string, CaseSpec> = {
	'sparkline-area': {
		base: {
			id: 'revenue',
			ariaLabel: 'Revenue',
			kind: 'area',
			data: sparklineRevenue,
			color: 'var(--chart-1)',
			height: 40,
			yDomain: [2800, 6200],
		},
		updated: sparklineRevenueUpdated,
	},
	'sparkline-line': {
		base: {
			id: 'visitors',
			ariaLabel: 'Visitors',
			kind: 'line',
			data: sparklineVisitors,
			color: 'var(--chart-2)',
			height: 40,
			endDot: true,
			yDomain: [1200, 2900],
		},
		updated: sparklineVisitorsUpdated,
	},
	'sparkline-bar': {
		base: {
			id: 'orders',
			ariaLabel: 'Orders',
			kind: 'bar',
			data: sparklineOrders,
			color: 'var(--chart-3)',
			height: 40,
			yDomain: [0, 220],
		},
		updated: sparklineOrdersUpdated,
	},
	'sparkline-crosshair-solid': {
		base: {
			id: 'crosshair-solid',
			ariaLabel: 'Crosshair solid',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
			crosshair: 'solid',
		},
	},
	'sparkline-crosshair-dashed': {
		base: {
			id: 'crosshair-dashed',
			ariaLabel: 'Crosshair dashed',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
			crosshair: 'dashed',
		},
	},
	'sparkline-crosshair-gradient': {
		base: {
			id: 'crosshair-gradient',
			ariaLabel: 'Crosshair gradient',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
			crosshair: 'gradient',
		},
	},
	'sparkline-crosshair-none': {
		base: {
			id: 'crosshair-none',
			ariaLabel: 'No crosshair',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
			crosshair: false,
		},
	},
	'sparkline-hover-default': {
		base: {
			id: 'spring-default',
			ariaLabel: 'Default spring',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
		},
	},
	'sparkline-hover-snappy': {
		base: {
			id: 'spring-snappy',
			ariaLabel: 'Snappy spring',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
			springConfig: { stiffness: 600, damping: 45 },
		},
	},
	'sparkline-hover-instant': {
		base: {
			id: 'spring-instant',
			ariaLabel: 'No spring',
			kind: 'line',
			data: sparklineRevenue,
			height: 48,
			hoverTransition: false,
		},
	},
	'sparkline-resize': {
		base: {
			id: 'resize-area',
			ariaLabel: 'Resizable revenue',
			kind: 'area',
			data: sparklineRevenue,
			color: 'var(--chart-1)',
			height: 40,
			yDomain: [2800, 6200],
		},
		resizable: true,
	},
	'sparkline-resize-hovered': {
		base: {
			id: 'resize-hovered',
			ariaLabel: 'Resizable hovered revenue',
			kind: 'area',
			data: sparklineRevenue,
			color: 'var(--chart-1)',
			height: 40,
			yDomain: [2800, 6200],
		},
		resizable: true,
		initialHover: 12,
	},
	'sparkline-controlled-initial': {
		base: {
			id: 'controlled-initial',
			ariaLabel: 'Controlled initial hover',
			kind: 'area',
			data: sparklineRevenue,
			color: 'var(--chart-1)',
			width: 400,
			height: 40,
			yDomain: [2800, 6200],
			hoverIndex: 5,
		},
	},
	'sparkline-reduced-motion': {
		base: {
			id: 'reduced-area',
			ariaLabel: 'Reduced motion revenue',
			kind: 'area',
			data: sparklineRevenue,
			color: 'var(--chart-1)',
			height: 40,
			yDomain: [2800, 6200],
		},
		updated: sparklineRevenueUpdated,
	},
}

const SYNCED_CASE = 'sparkline-synced'
const params = new URLSearchParams(window.location.search)
const caseName = params.get('case')
if (!caseName) {
	throw new Error('Missing required ?case= query parameter')
}
const isRadial = caseName.startsWith('radial-')
const radialControlled = caseName === 'radial-controlled'
const radialVariant = (
	radialControlled ? 'today-vs-yesterday' : caseName.slice('radial-'.length)
) as keyof typeof radialFixtures
const isStat = caseName === 'stat-flow'
const isProfit = caseName === 'profit-loss-line'
const isAreaGuide = caseName === 'guides-area'
const horizontalGuide = caseName === 'guides-bar-horizontal'
const isBarGuide = caseName === 'guides-bar' || horizontalGuide
const interactiveComposedGuide = caseName === 'guides-composed-interactive'
const isComposedGuide =
	caseName === 'guides-composed' || interactiveComposedGuide
const guideScenario = caseName.slice('guides-'.length)
const lineGuide =
	caseName.startsWith('guides-') && isLineGuideScenario(guideScenario)
		? lineGuideScenarios[guideScenario]
		: undefined
const isGuide =
	caseName === 'guides-line' ||
	isAreaGuide ||
	isBarGuide ||
	isComposedGuide ||
	lineGuide !== undefined
const isSynced = caseName === SYNCED_CASE
const spec = isSynced
	? undefined
	: Object.hasOwn(CASES, caseName)
		? CASES[caseName]
		: undefined
if (
	!isRadial &&
	!isStat &&
	!isProfit &&
	!isGuide &&
	!isSynced &&
	spec === undefined
) {
	throw new Error(
		`Unknown Effect UI oracle case "${caseName}". Registered cases: ${[SYNCED_CASE, ...Object.keys(CASES)].join(', ')}`,
	)
}

const Message = UiSchema.TaggedEnum({
	ToggleUpdate: {},
	ToggleResize: {},
	Replay: {},
	HoverObserved: { index: Schema.NullOr(Schema.Natural) },
})

const OracleHost = Html.component({
	name: 'Oracle.SparklineHost',
	props: Schema.Struct({}),
	model: Schema.Struct({
		updated: Schema.Boolean,
		narrow: Schema.Boolean,
		replay: Schema.Natural,
		hoverIndex: Schema.NullOr(Schema.Natural),
	}),
	message: Message,
}).make({
	init: () => ({
		updated: false,
		narrow: false,
		replay: 0,
		hoverIndex: null,
	}),
	update: {
		ToggleUpdate: ($) => $.evolve({ updated: !$.model.updated }),
		ToggleResize: ($) => $.evolve({ narrow: !$.model.narrow }),
		Replay: ($) => $.evolve({ replay: $.model.replay + 1 }),
		HoverObserved: ($, { index }) => $.evolve({ hoverIndex: index }),
	},
	view: (h, model) => {
		if (isRadial)
			return h.div.children(
				h.div
					.class('oracle-box radial-oracle')
					.attr('data-freeze', 'a')
					.children(
						RadialChart(h, {
							key: 'radial-' + model.replay,
							props: radialControlled
								? {
										...radialFixtures[radialVariant],
										hoveredIndex: model.updated
											? radialControlledSelection.next
											: radialControlledSelection.initial,
									}
								: radialFixtures[radialVariant],
						}),
					),
				h.div.class('oracle-controls').children(
					radialControlled &&
						h.button
							.attrs({ id: 'oracle-update', type: 'button' })
							.on('click', () => Message.ToggleUpdate())
							.children('Change selected bin'),
					h.button
						.attrs({ id: 'oracle-replay', type: 'button' })
						.on('click', () => Message.Replay())
						.children('Replay'),
				),
			)
		if (isStat) {
			return h.div.children(
				h.div.class('oracle-box').children(
					ChartStatFlow(h, {
						key: 'requests',
						props: {
							value: model.updated ? updatedRequests : initialRequests,
							label: 'Requests',
						},
					}),
				),
				h.div.class('oracle-controls').children(
					h.button
						.attrs({ id: 'oracle-update', type: 'button' })
						.on('click', () => Message.ToggleUpdate())
						.children('Update data'),
				),
			)
		}
		if (isProfit) {
			return h.div.class('oracle-box guide-oracle-box').children(
				TimeSeriesChart(h, {
					key: caseName,
					props: {
						id: caseName,
						ariaLabel: 'Profit and loss by day',
						kind: 'line',
						responsive: true,
						aspectRatio: 2,
						data: profitLossRows,
						series: [],
						profitLossLines: [{ dataKey: 'pnl', fadeEdges: false }],
						yAxes: [],
						grid: profitLossGrid,
						tooltip: {
							showDatePill: false,
							rows: [
								{
									dataKey: 'pnl',
									label: 'pnl',
									color: 'var(--color-emerald-500, oklch(69.6% 0.17 162.48))',
								},
							],
							backgroundColor: 'light-dark(white, rgb(36 36 36))',
						},
					},
				}),
			)
		}
		if (isBarGuide) {
			return h.div.class('oracle-box guide-oracle-box').children(
				BarChart(h, {
					key: caseName,
					props: {
						id: caseName,
						ariaLabel: 'Daily progress',
						responsive: true,
						aspectRatio: 2,
						data: barGuideRows,
						orientation: horizontalGuide ? 'horizontal' : 'vertical',
						xDataKey: 'day',
						layers: [
							{ kind: 'weekends', props: barGuideOptions.weekends[0] },
							{ kind: 'deadline', props: barGuideOptions.deadlines[0] },
							{ kind: 'trendLine', props: barGuideOptions.trendLines[0] },
							{
								kind: 'bar',
								props: { dataKey: 'value', fill: 'var(--chart-line-primary)' },
							},
							{
								kind: 'tooltip',
								props: { backgroundColor: 'light-dark(white, rgb(36 36 36))' },
							},
						],
					},
				}),
			)
		}
		if (isComposedGuide) {
			return h.div.class('oracle-box guide-oracle-box').children(
				ComposedChart(h, {
					key: caseName,
					props: {
						id: caseName,
						ariaLabel: 'Composed release progress',
						responsive: true,
						aspectRatio: 2,
						data: interactiveComposedGuide ? composedGuideRows : guideRows,
						maxBarSize: 24,
						layers: [
							{
								kind: 'band',
								props: (interactiveComposedGuide
									? composedGuideOptions
									: guideOptions
								).bands[0],
							},
							{ kind: 'weekends', props: guideOptions.weekends[0] },
							{ kind: 'deadline', props: guideOptions.deadlines[0] },
							{ kind: 'trendLine', props: guideOptions.trendLines[0] },
							{
								kind: 'seriesBar',
								props: {
									dataKey: interactiveComposedGuide ? 'bar' : 'low',
									fill: 'var(--chart-3)',
								},
							},
							{ kind: 'line', props: { dataKey: 'value', strokeWidth: 2 } },
							{ kind: 'xAxis', props: {} },
							{
								kind: 'tooltip',
								props: {
									showDatePill: false,
									backgroundColor: 'light-dark(white, rgb(36 36 36))',
								},
							},
						],
					},
				}),
			)
		}
		if (isGuide) {
			return h.div.class('oracle-box guide-oracle-box').children(
				TimeSeriesChart(h, {
					key: caseName,
					props: {
						...(lineGuide ?? guideOptions),
						id: caseName,
						ariaLabel: isAreaGuide
							? 'Release progress area'
							: 'Release progress',
						kind: isAreaGuide ? 'area' : 'line',
						responsive: true,
						aspectRatio: 2,
						data: lineGuide?.data ?? guideRows,
						series:
							guideScenario === 'band-standalone'
								? []
								: [
										isAreaGuide
											? {
													kind: 'area',
													dataKey: 'value',
													strokeWidth: 2,
													fillOpacity: 0.3,
												}
											: { kind: 'line', dataKey: 'value', strokeWidth: 2 },
									],
						yAxes: [],
						grid: { horizontal: false },
						tooltip: {
							showDatePill: false,
							backgroundColor: 'light-dark(white, rgb(36 36 36))',
						},
					},
				}),
			)
		}
		const chart = isSynced
			? h.div
					.attr('data-effect-sparkline-group', 'synced')
					.class('flex w-full flex-col gap-3')
					.children(
						[
							{
								id: 'synced-revenue',
								data: sparklineRevenue,
								color: 'var(--chart-1)',
							},
							{
								id: 'synced-visitors',
								data: sparklineVisitors,
								color: 'var(--chart-2)',
							},
							{
								id: 'synced-orders',
								data: sparklineSyncedOrders,
								color: 'var(--chart-3)',
							},
						].map((s) =>
							Sparkline(h, {
								key: `${s.id}-${model.replay}`,
								props: {
									id: s.id,
									ariaLabel: s.id,
									kind: 'line',
									data: s.data,
									color: s.color,
									height: 28,
									hoverIndex: model.hoverIndex,
								},
								onEmit: {
									HoverChanged: ({ index }) => Message.HoverObserved({ index }),
								},
							}),
						),
					)
			: (() => {
					const current = spec!
					const single = Sparkline(h, {
						key: `${current.base.id}-${model.replay}`,
						props: {
							...current.base,
							...(current.initialHover !== undefined
								? {
										hoverIndex:
											model.hoverIndex === null ? null : current.initialHover,
									}
								: {}),
							data:
								model.updated && current.updated
									? current.updated
									: current.base.data,
						},
						onEmit: {
							HoverChanged: ({ index }) => Message.HoverObserved({ index }),
						},
					})
					return current.resizable
						? h.div
								.style({ width: model.narrow ? '360px' : '100%' })
								.children(single)
						: single
				})()

		return h.div.children(
			h.div.class('oracle-box').children(chart),
			h.div.class('oracle-controls').children(
				h.button
					.attrs({ id: 'oracle-update', type: 'button' })
					.on('click', () => Message.ToggleUpdate())
					.children('update'),
				h.button
					.attrs({ id: 'oracle-resize', type: 'button' })
					.on('click', () => Message.ToggleResize())
					.children('resize'),
				h.button
					.attrs({ id: 'oracle-replay', type: 'button' })
					.on('click', () => Message.Replay())
					.children('replay'),
				h.output
					.attrs({ id: 'oracle-hover' })
					.children(
						model.hoverIndex === null ? 'null' : String(model.hoverIndex),
					),
			),
		)
	},
})

const target = document.getElementById('app')
if (!target) throw new Error('missing #app')
Effect.runFork(Layer.launch(BrowserHost.mount(OracleHost, {}, target)))

if (isRadial) installRadialOracle(document)
