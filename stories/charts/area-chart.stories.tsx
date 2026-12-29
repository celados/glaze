import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { AreaChart } from '@celados/glaze/area-chart'
import { AreaChartLoading } from '@celados/glaze/area-chart-loading'
import {
	cartesianTable,
	PlotOverlay,
	TimeSeriesShell,
} from '@celados/glaze/charts/cartesian'
import { createMemo, createSignal, Show } from 'solid-js'

import {
	areaRows,
	areaRowsUpdated,
} from '../../verification/charts/oracle/fixtures/area'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const ROWS = areaRows()
const UPDATED = areaRowsUpdated()

const meta: Meta = {
	title: 'Charts/Area Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Revenue and Costs"
				subtitle="Time-series area chart with entrance reveal, crosshair tooltip and data updates."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<AreaChart
					data={updated() ? UPDATED : ROWS}
					aspectRatio="2/1"
					grid={{ horizontal: true }}
					areas={[
						{
							dataKey: 'revenue',
							fill: 'var(--chart-line-primary)',
							fillOpacity: 0.3,
							fadeEdges: true,
						},
						{
							dataKey: 'costs',
							fill: 'var(--chart-line-secondary)',
							fillOpacity: 0.3,
							fadeEdges: true,
						},
					]}
					xAxis
					tooltip
				/>
			</ChartStage>
		)
	},
}

export const Pattern: Story = {
	render: () => (
		<ChartStage
			title="Pattern Fill"
			subtitle="Diagonal pattern fill composed under a crisp stroke."
		>
			<AreaChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				patternAreas={[
					{
						dataKey: 'revenue',
						patternPreset: 'diagonal',
						patternColor: 'var(--chart-1)',
					},
				]}
				areas={[{ dataKey: 'revenue', fillOpacity: 0, strokeWidth: 2.5 }]}
				xAxis
				tooltip
			/>
		</ChartStage>
	),
}

export const Background: Story = {
	render: () => (
		<ChartStage
			title="Dotted Background"
			subtitle="Plot backdrop pattern paired with an edge-faded area."
		>
			<AreaChart
				data={ROWS}
				aspectRatio="2/1"
				background={{ pattern: 'dots', color: 'var(--chart-grid)' }}
				grid={{ horizontal: true }}
				areas={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						fillOpacity: 0.3,
						fadeEdges: true,
					},
				]}
				xAxis
				tooltip
			/>
		</ChartStage>
	),
}

export const Loading: Story = {
	render: () => {
		const [status, setStatus] = createSignal<'loading' | 'ready'>('loading')
		const [style, setStyle] = createSignal<'pulse' | 'sweep'>('pulse')
		return (
			<ChartStage
				title="Loading State"
				subtitle="Switch between pulse, sweep and revealed data."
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
				<AreaChart
					data={ROWS}
					aspectRatio="2/1"
					status={status()}
					grid={{ horizontal: true }}
					areas={[
						{
							dataKey: 'revenue',
							fill: 'var(--chart-line-primary)',
							fillOpacity: 0.3,
							fadeEdges: true,
							loadingStyle: style(),
						},
						{
							dataKey: 'costs',
							fill: 'var(--chart-line-secondary)',
							fillOpacity: 0.3,
							fadeEdges: true,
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
			title="AreaChartLoading"
			subtitle="Standalone loading placeholder before data arrives."
		>
			<AreaChartLoading aspectRatio="2/1" loadingStyle="pulse" />
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const target = 18_000
		const table = createMemo(() =>
			cartesianTable(
				{ grid: { horizontal: true }, xAxis: true, tooltip: true },
				[
					[
						'area',
						{
							dataKey: 'revenue',
							fill: 'var(--chart-line-primary)',
							fillOpacity: 0.28,
							fadeEdges: true,
						},
					],
				],
			),
		)
		return (
			<ChartStage
				title="Custom Plot Overlay"
				subtitle="Composed with TimeSeriesShell and PlotOverlay from @celados/glaze/charts/cartesian."
			>
				<TimeSeriesShell
					data={ROWS}
					aspectRatio="2/1"
					kindLabel="Area chart"
					table={table()}
					overlay={(chart) => {
						const targetY = () => chart.yScale()(target)
						const focused = () => chart.tooltipData()
						const activeValue = () => {
							const td = focused()
							const raw = td ? td.point.revenue : ROWS[ROWS.length - 1]?.revenue
							return typeof raw === 'number'
								? `$${raw.toLocaleString('en-US')}`
								: '—'
						}
						return (
							<>
								<PlotOverlay margin={chart.margin()}>
									<Show
										when={chart.innerWidth() > 0 && Number.isFinite(targetY())}
									>
										<line
											x1={0}
											x2={chart.innerWidth()}
											y1={targetY()}
											y2={targetY()}
											stroke="var(--chart-3)"
											stroke-dasharray="4 4"
											stroke-width={1.5}
										/>
										<text
											x={chart.innerWidth() - 4}
											y={targetY() - 6}
											text-anchor="end"
											fill="var(--chart-3)"
											font-size="11"
											font-weight="500"
										>
											Target $18,000
										</text>
									</Show>
								</PlotOverlay>
								<OverlayBadge
									label={focused() ? 'Focused revenue' : 'Latest revenue'}
									value={activeValue()}
								/>
							</>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
