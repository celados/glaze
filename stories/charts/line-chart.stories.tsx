import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ChartBrushLayout } from '@celados/glaze/chart-brush-layout'
import { ChartLegend } from '@celados/glaze/chart-legend'
import {
	cartesianTable,
	PlotOverlay,
	TimeSeriesShell,
} from '@celados/glaze/charts/cartesian'
import { LineChart } from '@celados/glaze/line-chart'
import { LineChartLoading } from '@celados/glaze/line-chart-loading'
import { buildProjectionPath } from '@celados/glaze/projection-path'
import { createMemo, createSignal, onSettled, Show } from 'solid-js'

import {
	areaRows,
	areaRowsUpdated,
} from '../../verification/charts/oracle/fixtures/area'
import {
	demoMarkers,
	docsMarkers,
	lineRows,
} from '../../verification/charts/oracle/fixtures/line'
import {
	ChartButton,
	ChartSplit,
	ChartStage,
	SegmentStatsBar,
} from './chart-stage'

const AREA_ROWS = areaRows()
const AREA_UPDATED = areaRowsUpdated()
const ROWS = lineRows()
const STRIP_MARGIN = { top: 4, right: 40, bottom: 4, left: 40 }

const users = { dataKey: 'users', stroke: 'var(--chart-line-primary)' }
const pageviews = {
	dataKey: 'pageviews',
	stroke: 'var(--chart-line-secondary)',
}

const LEGEND_ITEMS = [
	{ label: 'Users', value: 1840, color: 'var(--chart-line-primary)' },
	{ label: 'Pageviews', value: 4210, color: 'var(--chart-line-secondary)' },
]

const DATE_FMT = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
})

const meta: Meta = {
	title: 'Charts/Line Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Revenue and Costs"
				subtitle="Multi-series time-series line chart with axes and crosshair tooltip."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<LineChart
					data={updated() ? AREA_UPDATED : AREA_ROWS}
					aspectRatio="2/1"
					grid={{ horizontal: true }}
					lines={[
						{ dataKey: 'revenue' },
						{ dataKey: 'costs', stroke: 'var(--chart-line-secondary)' },
					]}
					xAxis
					yAxis
					tooltip
				/>
			</ChartStage>
		)
	},
}

export const Markers: Story = {
	render: () => (
		<ChartStage
			title="Event and Point Markers"
			subtitle="Annotated milestones on the x axis paired with dashed forecast tails."
		>
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				lines={[
					{
						...users,
						showMarkers: true,
						markers: { radius: 5, fill: 'var(--chart-line-primary)' },
						dashFromIndex: 22,
						dashArray: '6,4',
					},
					pageviews,
				]}
				xAxis
				tooltip
				chartMarkers={[{ items: demoMarkers() }]}
			/>
		</ChartStage>
	),
}

export const ReferenceArea: Story = {
	render: () => (
		<ChartStage
			title="Reference Area"
			subtitle="Target threshold band drawn behind the series."
		>
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				referenceAreas={[
					{ y1: 1200, y2: 1800, showMarkers: true, strokeStyle: 'dashed' },
				]}
				lines={[users]}
				xAxis
				tooltip
			/>
		</ChartStage>
	),
}

const projection = (mode: 'target' | 'auto') =>
	buildProjectionPath({
		sourceData: ROWS as unknown as Record<string, unknown>[],
		seriesKey: 'users',
		mode,
		...(mode === 'target' ? { endValue: 301 } : { autoMethod: 'lastSegment' }),
		pathDensity: 'endpoints',
		horizonPoints: 6,
	})

const projectionLine = (data: ReturnType<typeof projection>) => ({
	curveKind: 'bezier' as const,
	data,
	gradientEnd: 'var(--chart-5)',
	gradientStart: 'var(--chart-3)',
	showEndMarker: true,
	stroke: 'var(--chart-3)',
	strokeDasharray: '1,4',
	strokeStyle: 'gradient' as const,
	strokeWidth: 2,
})

export const Projection: Story = {
	render: () => (
		<ChartStage
			title="Projection Paths"
			subtitle="Forecast paths generated with buildProjectionPath and terminal rings."
		>
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				lines={[users]}
				terminalMarkers={[
					{ dataKey: 'users', ringGap: 6, stroke: 'var(--chart-1)' },
				]}
				projectionLines={[
					projectionLine(projection('target')),
					projectionLine(projection('auto')),
				]}
				xAxis
				tooltip
			/>
		</ChartStage>
	),
}

export const Legend: Story = {
	render: () => {
		const [hovered, setHovered] = createSignal<number | null>(null)
		return (
			<ChartStage
				title="Linked Legend"
				subtitle="Hovering a legend row dims unselected series in the chart."
			>
				<ChartSplit
					side={
						<ChartLegend
							hoveredIndex={hovered()}
							items={LEGEND_ITEMS}
							onHover={setHovered}
							title="Series"
						/>
					}
				>
					<LineChart
						data={ROWS}
						aspectRatio="2/1"
						grid={{ horizontal: true }}
						lines={[
							{
								...users,
								showMarkers: true,
								markers: { radius: 5, fill: 'var(--chart-line-primary)' },
								dashFromIndex: 22,
								dashArray: '6,4',
							},
							pageviews,
						]}
						xAxis
						tooltip
						chartMarkers={[{ items: docsMarkers() }]}
						legendHover={hovered()}
					/>
				</ChartSplit>
			</ChartStage>
		)
	},
}

export const Brush: Story = {
	render: () => (
		<ChartStage
			title="Brush Layout"
			subtitle="Drag or resize the lower brush strip to zoom the time window."
		>
			<div style={{ height: '360px', 'min-height': '0' }}>
				<ChartBrushLayout
					data={ROWS}
					enabled
					height={72}
					brushStrip={(layout) => (
						<LineChart
							animationDuration={0}
							data={ROWS}
							margin={STRIP_MARGIN}
							status="ready"
							style={{ aspectRatio: 'unset', height: '100%' }}
							lines={[
								{
									animate: false,
									dataKey: 'users',
									fadeEdges: true,
									showHighlight: false,
									stroke: 'var(--chart-line-primary)',
									strokeWidth: 2,
								},
							]}
							brush={{
								get initialSelection() {
									return layout.brushSelection
								},
								onSelectionChange: layout.onBrushSelectionChange,
								selectionPattern: { color: 'var(--chart-1)' },
							}}
						/>
					)}
				>
					{(layout) => (
						<LineChart
							data={ROWS}
							style={{ aspectRatio: 'unset', height: '100%' }}
							xDomain={layout.xDomain}
							xDomainSlotCount={layout.xDomainSlotCount}
							yDomainTween
							grid={{ horizontal: true, stroke: 'var(--chart-grid)' }}
							lines={[
								{
									dataKey: 'users',
									fadeEdges: true,
									stroke: 'var(--chart-line-primary)',
									strokeWidth: 2,
								},
							]}
							xAxis
							tooltip
						/>
					)}
				</ChartBrushLayout>
			</div>
		</ChartStage>
	),
}

export const Loading: Story = {
	render: () => {
		const [status, setStatus] = createSignal<'loading' | 'ready'>('loading')
		const [style, setStyle] = createSignal<'pulse' | 'sweep'>('sweep')
		return (
			<ChartStage
				title="Loading State"
				subtitle="Toggle pulse or sweep skeletons before revealing the line series."
				actions={
					<>
						<ChartButton
							label="Pulse"
							pressed={status() === 'loading' && style() === 'pulse'}
							onClick={() => {
								setStyle('pulse')
								setStatus('loading')
							}}
						/>
						<ChartButton
							label="Sweep"
							pressed={status() === 'loading' && style() === 'sweep'}
							onClick={() => {
								setStyle('sweep')
								setStatus('loading')
							}}
						/>
						<ChartButton
							label="Ready"
							pressed={status() === 'ready'}
							onClick={() => setStatus('ready')}
						/>
					</>
				}
			>
				<LineChart
					data={AREA_ROWS}
					aspectRatio="2/1"
					status={status()}
					grid={{ horizontal: true }}
					lines={[
						{
							dataKey: 'revenue',
							stroke: 'var(--chart-line-primary)',
							loadingStyle: style(),
						},
						{
							dataKey: 'costs',
							stroke: 'var(--chart-line-secondary)',
							loadingStyle: style(),
						},
					]}
					xAxis
					tooltip
				/>
			</ChartStage>
		)
	},
}

export const LoadingPlaceholder: Story = {
	render: () => (
		<ChartStage
			title="LineChartLoading"
			subtitle="Standalone line skeleton placeholder."
		>
			<LineChartLoading aspectRatio="2/1" loadingStyle="pulse" />
		</ChartStage>
	),
}

export const SegmentOverlay: Story = {
	render: () => {
		const [selectionSource, setSelectionSource] =
			createSignal<
				() => { active: boolean; startIndex: number; endIndex: number } | null
			>()
		const range = createMemo(() => {
			const sel = selectionSource()?.()
			return sel?.active
				? { start: sel.startIndex, end: sel.endIndex }
				: { start: 0, end: ROWS.length - 1 }
		})
		const stats = createMemo(() => {
			const { start, end } = range()
			const a = ROWS[Math.max(0, Math.min(ROWS.length - 1, start))]
			const b = ROWS[Math.max(0, Math.min(ROWS.length - 1, end))]
			const first = a?.users ?? 0
			const last = b?.users ?? 0
			const diff = last - first
			const pct = first === 0 ? 0 : (diff / first) * 100
			const sign = diff >= 0 ? '+' : ''
			return {
				value: last.toLocaleString('en-US'),
				delta: `${sign}${diff.toLocaleString('en-US')} (${sign}${pct.toFixed(1)}%)`,
				positive: diff >= 0,
				label: `${DATE_FMT.format(a.date)} – ${DATE_FMT.format(b.date)}`,
			}
		})
		const table = createMemo(() =>
			cartesianTable(
				{
					grid: { horizontal: true },
					xAxis: true,
					tooltip: true,
					segment: true,
				},
				[['line', users]],
			),
		)
		return (
			<ChartStage
				title="Segment Stats Header (Overlay)"
				subtitle="Drag across the chart to measure change over any date range using TimeSeriesShell overlay state."
			>
				<SegmentStatsBar
					value={stats().value}
					unit="users"
					delta={stats().delta}
					positive={stats().positive}
					range={stats().label}
				/>
				<TimeSeriesShell
					data={ROWS}
					aspectRatio="2/1"
					kindLabel="Line chart"
					segment
					table={table()}
					overlay={(chart) => {
						onSettled(() => {
							setSelectionSource(() => chart.selection)
						})
						const activeSelection = () => {
							const sel = chart.selection()
							return sel?.active ? sel : null
						}
						return (
							<PlotOverlay margin={chart.margin()}>
								<Show when={activeSelection()}>
									{(sel) => (
										<rect
											x={Math.min(sel().startX, sel().endX)}
											y={0}
											width={Math.abs(sel().endX - sel().startX)}
											height={chart.innerHeight()}
											fill="var(--chart-1)"
											fill-opacity={0.08}
										/>
									)}
								</Show>
							</PlotOverlay>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
