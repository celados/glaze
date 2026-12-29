import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ChartLegend } from '@celados/glaze/chart-legend'
import {
	composedOrder,
	ComposedShell,
	composedTable,
} from '@celados/glaze/charts/composed'
import { PlotOverlay } from '@celados/glaze/charts/kit'
import { ComposedChart } from '@celados/glaze/composed-chart'
import { curveCatmullRom } from 'd3-shape'
import { createMemo, createSignal, Show } from 'solid-js'

import {
	composedRows,
	composedRowsUpdated,
} from '../../verification/charts/oracle/fixtures/composed'
import {
	ChartButton,
	ChartSplit,
	ChartStage,
	OverlayBadge,
} from './chart-stage'

const smoothCurve = curveCatmullRom.alpha(0.42)
const ROWS = composedRows()
const UPDATED = composedRowsUpdated()
const STACKED_ROWS = ROWS.slice(0, 14)

const LEGEND_ITEMS = [
	{ label: 'Units', value: 1420, color: 'var(--chart-3)' },
	{ label: 'Run Rate', value: 2180, color: 'var(--chart-4)' },
	{ label: 'Revenue', value: 3640, color: 'var(--chart-1)' },
]

const meta: Meta = {
	title: 'Charts/Composed Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Area, Bars and Line"
				subtitle="Combined series sharing one time axis and value scale."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<ComposedChart
					aspectRatio="2 / 1"
					barGap={0}
					data={updated() ? UPDATED : ROWS}
					maxBarSize={32}
					xDataKey="date"
					grid={{ horizontal: true }}
					areas={[
						{
							curve: smoothCurve,
							dataKey: 'runRate',
							fill: 'var(--chart-4)',
							fillOpacity: 0.32,
						},
					]}
					bars={[{ dataKey: 'units', fill: 'var(--chart-3)', radius: 4 }]}
					lines={[
						{
							curve: smoothCurve,
							dataKey: 'revenue',
							stroke: 'var(--chart-1)',
							strokeWidth: 2.5,
						},
					]}
					tooltip={{ showCrosshair: false }}
					xAxis={{ numTicks: 8 }}
				/>
			</ChartStage>
		)
	},
}

export const Stacked: Story = {
	render: () => {
		const [hovered, setHovered] = createSignal<number | null>(null)
		return (
			<ChartStage
				title="Stacked Bars + Trend Line"
				subtitle="Stacked bar breakdown overlaid with a trend line and linked legend."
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
					<ComposedChart
						aspectRatio="2 / 1"
						data={STACKED_ROWS}
						margin={{ left: 48 }}
						maxBarSize={24}
						stacked
						stackGap={2}
						xDataKey="date"
						grid={{ horizontal: true }}
						bars={[
							{ dataKey: 'units', fill: 'var(--chart-3)', radius: 3 },
							{ dataKey: 'runRate', fill: 'var(--chart-4)', radius: 3 },
						]}
						lines={[
							{
								dataKey: 'revenue',
								stroke: 'var(--chart-1)',
								strokeWidth: 2,
							},
						]}
						tooltip
						xAxis={{ numTicks: 5 }}
						yAxis
						legendHover={hovered()}
					/>
				</ChartSplit>
			</ChartStage>
		)
	},
}

export const Overlay: Story = {
	render: () => {
		const cfg = {
			data: STACKED_ROWS,
			xDataKey: 'date',
			grid: { horizontal: true },
			bars: [{ dataKey: 'units', fill: 'var(--chart-3)', radius: 3 }],
			lines: [
				{
					curve: smoothCurve,
					dataKey: 'revenue',
					stroke: 'var(--chart-1)',
					strokeWidth: 2.5,
				},
			],
			tooltip: true,
			xAxis: { numTicks: 5 },
		}
		const table = createMemo(() => composedTable(cfg))
		const order = createMemo(() => composedOrder(cfg))
		const peak = Math.max(...STACKED_ROWS.map((r) => r.revenue))
		return (
			<ChartStage
				title="Composed Overlay"
				subtitle="Peak ceiling marker and focused-index readout via ComposedShell overlay."
			>
				<ComposedShell
					aspectRatio="2 / 1"
					data={STACKED_ROWS}
					maxBarSize={24}
					xDataKey="date"
					table={table()}
					order={order()}
					overlay={(chart) => {
						const peakY = () => chart.yScale()(peak)
						const td = () => chart.tooltipData()
						return (
							<>
								<PlotOverlay margin={chart.margin()}>
									<Show
										when={chart.innerWidth() > 0 && Number.isFinite(peakY())}
									>
										<line
											x1={0}
											x2={chart.innerWidth()}
											y1={peakY()}
											y2={peakY()}
											stroke="var(--chart-1)"
											stroke-dasharray="3 4"
											stroke-opacity={0.7}
										/>
									</Show>
								</PlotOverlay>
								<OverlayBadge
									label={td() ? `Point #${td()!.index + 1}` : 'Peak revenue'}
									value={
										td()
											? `$${Number(td()!.point.revenue).toLocaleString('en-US')}`
											: `$${peak.toLocaleString('en-US')}`
									}
								/>
							</>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
