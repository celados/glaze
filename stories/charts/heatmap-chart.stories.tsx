import type { HeatmapLevelStyles } from '@celados/glaze/heatmap-chart'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { HeatmapShell, heatmapTable } from '@celados/glaze/charts/heatmap'
import {
	HEATMAP_DEFAULT_LEVEL_STYLES,
	HeatmapChart,
	HeatmapChartLoading,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
} from '@celados/glaze/heatmap-chart'
import { createMemo, createSignal } from 'solid-js'

import { heatmapData } from '../../verification/charts/oracle/fixtures/heatmap'
import {
	ChartButton,
	ChartStack,
	ChartStage,
	OverlayBadge,
} from './chart-stage'

const COLUMNS = heatmapData(52)
const COLUMNS_26 = heatmapData(26)

const LEVEL_STYLES: HeatmapLevelStyles = [
	HEATMAP_DEFAULT_LEVEL_STYLES[0],
	HEATMAP_DEFAULT_LEVEL_STYLES[1],
	{
		...HEATMAP_DEFAULT_LEVEL_STYLES[2],
		fillMode: 'pattern',
		pattern: 'diagonal',
	},
	HEATMAP_DEFAULT_LEVEL_STYLES[3],
	HEATMAP_DEFAULT_LEVEL_STYLES[4],
]

const meta: Meta = {
	title: 'Charts/Heatmap Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => (
		<ChartStage
			title="Contribution Heatmap"
			subtitle="52-week calendar grid paired with an interactive legend."
		>
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<ChartStack>
						<HeatmapChart
							cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
							data={COLUMNS}
							layout="fluid"
							tooltip={{ instant: true }}
							xAxis
							yAxis
						/>
						<HeatmapLegend inactiveOpacity={1} inactiveScale={1} />
					</ChartStack>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</ChartStage>
	),
}

export const Dimming: Story = {
	render: () => (
		<ChartStage
			title="Hover Dimming and Scale"
			subtitle="Hovering a cell or legend level highlights matching intensity."
		>
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<ChartStack>
						<HeatmapChart
							cells={{ activeScale: 1.15, inactiveOpacity: 0.3 }}
							data={COLUMNS_26}
							layout="fluid"
							tooltip
							xAxis
							yAxis
						/>
						<HeatmapLegend inactiveOpacity={0.3} />
					</ChartStack>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</ChartStage>
	),
}

export const Separators: Story = {
	render: () => (
		<ChartStage
			title="Quarter Separators and Patterns"
			subtitle="Quarterly gutters, patterned mid-level cells and gradient legend."
		>
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<ChartStack>
						<HeatmapChart
							cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
							data={COLUMNS}
							layout="fluid"
							levelStyles={LEVEL_STYLES}
							separator={{
								gradient: {
									from: 'var(--chart-label)',
									fromOpacity: 0,
									to: 'var(--chart-label)',
									toOpacity: 0,
									via: 'var(--chart-label)',
									viaOpacity: 0.45,
								},
								groupBy: 'quarter',
								showLabels: true,
								spacing: 12,
							}}
							tooltip={{ instant: true }}
							xAxis
							yAxis={{ labelFormat: 'initial', tickFilter: 'all' }}
						/>
						<HeatmapLegend
							inactiveOpacity={1}
							inactiveScale={1}
							levelStyles={LEVEL_STYLES}
							variant="gradient"
						/>
					</ChartStack>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</ChartStage>
	),
}

export const Loading: Story = {
	render: () => {
		const [ready, setReady] = createSignal(false)
		return (
			<ChartStage
				title="Loading State"
				subtitle="Switch between shimmering grid cells and loaded activity."
				actions={
					<ChartButton
						label={ready() ? 'Show loading' : 'Reveal data'}
						pressed={!ready()}
						onClick={() => setReady((r) => !r)}
					/>
				}
			>
				<HeatmapChart
					animate={ready()}
					cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
					data={COLUMNS}
					layout="fluid"
					status={ready() ? 'ready' : 'loading'}
					tooltip={{ instant: true }}
					xAxis
					yAxis
				/>
			</ChartStage>
		)
	},
}

export const LoadingPlaceholder: Story = {
	render: () => (
		<ChartStage
			title="HeatmapChartLoading"
			subtitle="Standalone heatmap loading skeleton."
		>
			<HeatmapChartLoading data={COLUMNS} />
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			heatmapTable({
				cells: { activeScale: 1.1, inactiveOpacity: 0.4 },
				tooltip: { instant: true },
				xAxis: true,
				yAxis: true,
			}),
		)
		return (
			<ChartStage
				title="Heatmap Overlay"
				subtitle="Hovered cell coordinates and activity count via HeatmapShell overlay."
			>
				<HeatmapShell
					data={COLUMNS_26}
					layout="fluid"
					table={table()}
					overlay={(chart) => {
						const cell = () => chart.hoveredCell()
						const valueText = () => {
							const c = cell()
							if (!c) return `${chart.columnCount()} weeks`
							const bin = chart.data()[c.column]?.bins[c.row]
							return bin
								? `W${c.column + 1} · ${bin.count} events`
								: `W${c.column + 1}`
						}
						return (
							<OverlayBadge
								label={cell() ? 'Cell' : 'Window'}
								value={valueText()}
								position="bottom"
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
