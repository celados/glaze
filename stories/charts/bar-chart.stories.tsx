import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { BarChart } from '@celados/glaze/bar-chart'
import { BarChartLoading } from '@celados/glaze/bar-chart-loading'
import { ChartLegend } from '@celados/glaze/chart-legend'
import { BarShell, barTable } from '@celados/glaze/charts/bar'
import { PlotOverlay } from '@celados/glaze/charts/kit'
import { createMemo, createSignal, Show } from 'solid-js'

import {
	barRows,
	barRowsUpdated,
} from '../../verification/charts/oracle/fixtures/bar'
import {
	ChartButton,
	ChartSplit,
	ChartStage,
	OverlayBadge,
} from './chart-stage'

const ROWS = barRows()
const UPDATED = barRowsUpdated()

const LEGEND_ITEMS = [
	{ label: 'Revenue (gradient)', value: 5840, color: 'var(--chart-1)' },
	{ label: 'Profit (solid)', value: 2140, color: 'var(--chart-2)' },
]

const meta: Meta = {
	title: 'Charts/Bar Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Grouped Bars"
				subtitle="Vertical grouped bars with rounded caps and category hover."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<BarChart
					data={updated() ? UPDATED : ROWS}
					xDataKey="month"
					aspectRatio="2/1"
					grid={{ horizontal: true }}
					bars={[
						{
							dataKey: 'revenue',
							fill: 'var(--chart-line-primary)',
							lineCap: 'round',
						},
						{
							dataKey: 'profit',
							fill: 'var(--chart-line-secondary)',
							lineCap: 'round',
						},
					]}
					xAxis
					tooltip
				/>
			</ChartStage>
		)
	},
}

export const Stacked: Story = {
	render: () => (
		<ChartStage
			title="Stacked Bars"
			subtitle="Stacked series with gap spacing and a y axis."
		>
			<BarChart
				data={ROWS}
				xDataKey="month"
				aspectRatio="2/1"
				stacked
				stackGap={2}
				grid={{ horizontal: true }}
				bars={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						lineCap: 'round',
					},
					{
						dataKey: 'profit',
						fill: 'var(--chart-line-secondary)',
						lineCap: 'round',
					},
				]}
				xAxis
				yAxis
				tooltip
			/>
		</ChartStage>
	),
}

export const Horizontal: Story = {
	render: () => (
		<ChartStage
			title="Horizontal Bars"
			subtitle="Horizontal orientation with vertical grid lines."
		>
			<BarChart
				data={ROWS}
				xDataKey="month"
				aspectRatio="2/1"
				orientation="horizontal"
				grid={{ vertical: true }}
				bars={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						lineCap: 'round',
					},
					{
						dataKey: 'profit',
						fill: 'var(--chart-line-secondary)',
						lineCap: 'round',
					},
				]}
				yAxis
				tooltip
			/>
		</ChartStage>
	),
}

export const Depth: Story = {
	render: () => (
		<ChartStage
			title="Depth Bars"
			subtitle="Extruded bars with ground shadow and active-column pulse."
		>
			<BarChart
				data={ROWS}
				xDataKey="month"
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				bars={[{ dataKey: 'revenue', fill: 'var(--chart-1)' }]}
				depth={{
					groundShadow: 0.26,
					back: [{ dataKey: 'revenue', color: 'var(--chart-1)' }],
					front: [{ dataKey: 'revenue' }],
					pulse: [
						{
							dataKey: 'revenue',
							activeIndex: ROWS.length - 1,
							pulsePaused: false,
						},
					],
				}}
				xAxis
				tooltip
			/>
		</ChartStage>
	),
}

export const Squares: Story = {
	render: () => {
		const [hoveredIndex, setHoveredIndex] = createSignal<number | null>(null)
		return (
			<ChartStage
				title="Bar Squares with Legend"
				subtitle="Tiled square columns on subtle tracks with linked legend hover."
			>
				<ChartSplit
					side={
						<ChartLegend
							hoveredIndex={hoveredIndex()}
							items={LEGEND_ITEMS}
							onHover={setHoveredIndex}
							title="Series"
						/>
					}
				>
					<BarChart
						data={ROWS}
						xDataKey="month"
						aspectRatio="2/1"
						grid={{ horizontal: true }}
						columnTrack={{ fill: 'var(--gc-muted)', opacity: 0.15 }}
						barSquares={[
							{
								dataKey: 'revenue',
								fill: 'var(--chart-1)',
								useGradient: true,
								gradientStops: [
									{ offset: 0, color: 'var(--chart-1)' },
									{ offset: 100, color: 'var(--chart-2)' },
								],
							},
							{
								dataKey: 'profit',
								fill: 'var(--chart-2)',
							},
						]}
						xAxis
						tooltip
						legendHover={hoveredIndex()}
					/>
				</ChartSplit>
			</ChartStage>
		)
	},
}

export const Loading: Story = {
	render: () => {
		const [loading, setLoading] = createSignal(true)
		return (
			<ChartStage
				title="Loading State"
				subtitle="Shimmering bar skeleton before revealing real categories."
				actions={
					<ChartButton
						label={loading() ? 'Reveal data' : 'Show loading'}
						pressed={loading()}
						onClick={() => setLoading((l) => !l)}
					/>
				}
			>
				<BarChart
					data={ROWS}
					xDataKey="month"
					aspectRatio="2/1"
					status={loading() ? 'loading' : 'ready'}
					grid={{ horizontal: true }}
					bars={[
						{
							dataKey: 'revenue',
							fill: 'var(--chart-line-primary)',
							lineCap: 'round',
						},
						{
							dataKey: 'profit',
							fill: 'var(--chart-line-secondary)',
							lineCap: 'round',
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
			title="BarChartLoading"
			subtitle="Standalone bar chart skeleton placeholder."
		>
			<BarChartLoading aspectRatio="2/1" />
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const avg = Math.round(
			ROWS.reduce((acc, r) => acc + r.revenue, 0) / ROWS.length,
		)
		const table = createMemo(() =>
			barTable({
				grid: { horizontal: true },
				bars: [
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						lineCap: 'round',
					},
				],
				xAxis: true,
				tooltip: true,
			}),
		)
		return (
			<ChartStage
				title="Bar Overlay"
				subtitle="Average benchmark line and hovered category badge via BarShell overlay."
			>
				<BarShell
					data={ROWS}
					xDataKey="month"
					aspectRatio="2/1"
					table={table()}
					overlay={(chart) => {
						const avgY = () => chart.yScale()(avg)
						const row = () => chart.hoveredRow()
						const valueText = () => {
							const r = row()
							if (r)
								return `${String(r.month)} · $${Number(r.revenue).toLocaleString('en-US')}`
							return `Avg $${avg.toLocaleString('en-US')}`
						}
						return (
							<>
								<PlotOverlay margin={chart.margin()}>
									<Show
										when={chart.innerWidth() > 0 && Number.isFinite(avgY())}
									>
										<line
											x1={0}
											x2={chart.innerWidth()}
											y1={avgY()}
											y2={avgY()}
											stroke="var(--chart-4)"
											stroke-dasharray="4 4"
											stroke-width={1.5}
										/>
									</Show>
								</PlotOverlay>
								<OverlayBadge
									label={row() ? 'Hovered' : 'Mean'}
									value={valueText()}
								/>
							</>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
