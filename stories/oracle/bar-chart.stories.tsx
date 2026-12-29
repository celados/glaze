// Glaze side of the `bar-*` chart oracle cases (verification/charts/oracle/cases/bar.ts).
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { BarChart } from '@celados/glaze/bar-chart'
import { BarChartLoading } from '@celados/glaze/bar-chart-loading'
import { ChartLegend } from '@celados/glaze/chart-legend'
import { createSignal } from 'solid-js'

import {
	barRows,
	barRowsUpdated,
} from '../../verification/charts/oracle/fixtures/bar'

import '../../verification/charts/oracle/frame.css'

const ROWS = barRows()
const UPDATED = barRowsUpdated()
const FRAMES = ['a', 'b', 'c'] as const

const LEGEND_ITEMS = [
	{ label: 'Revenue (gradient)', value: 100, color: 'var(--chart-1)' },
	{ label: 'Profit (pattern)', value: 100, color: 'var(--chart-2)' },
]

const meta: Meta = {
	title: 'Oracle/BarChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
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
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-update"
						type="button"
						onClick={() => setUpdated((u) => !u)}
					>
						update
					</button>
				</div>
			</>
		)
	},
}

export const Stacked: Story = {
	render: () => (
		<div class="oracle-box">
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
		</div>
	),
}

export const Horizontal: Story = {
	render: () => (
		<div class="oracle-box">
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
		</div>
	),
}

export const Depth: Story = {
	render: () => (
		<div class="oracle-box">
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
							pulsePaused: true,
						},
					],
				}}
				xAxis
				tooltip
			/>
		</div>
	),
}

export const DepthPulse: Story = {
	render: () => {
		const [frame, setFrame] = createSignal(0)
		return (
			<>
				<div class="oracle-box" data-freeze={FRAMES[frame()]}>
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
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-freeze"
						type="button"
						onClick={() => setFrame((f) => (f + 1) % FRAMES.length)}
					>
						freeze
					</button>
				</div>
			</>
		)
	},
}

export const Squares: Story = {
	render: () => {
		const [hoveredIndex, setHoveredIndex] = createSignal<number | null>(null)
		return (
			<>
				<div class="oracle-box">
					<div
						style={{
							display: 'flex',
							gap: '32px',
							'align-items': 'flex-start',
						}}
					>
						<div style={{ flex: '1', 'min-width': '0' }}>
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
						</div>
						<div style={{ width: '200px' }}>
							<ChartLegend
								hoveredIndex={hoveredIndex()}
								items={LEGEND_ITEMS}
								onHover={setHoveredIndex}
								title="Series"
							/>
						</div>
					</div>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-legend-0"
						type="button"
						onClick={() => setHoveredIndex(0)}
					>
						revenue
					</button>
					<button
						id="oracle-legend-1"
						type="button"
						onClick={() => setHoveredIndex(1)}
					>
						profit
					</button>
					<button
						id="oracle-legend-none"
						type="button"
						onClick={() => setHoveredIndex(null)}
					>
						none
					</button>
				</div>
			</>
		)
	},
}

export const Loading: Story = {
	render: () => {
		const [loading, setLoading] = createSignal(true)
		const [frame, setFrame] = createSignal(0)
		return (
			<>
				<div
					class="oracle-box"
					data-freeze={loading() ? FRAMES[frame()] : undefined}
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
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-freeze"
						type="button"
						onClick={() => setFrame((f) => (f + 1) % FRAMES.length)}
					>
						freeze
					</button>
					<button
						id="oracle-toggle"
						type="button"
						onClick={() => setLoading((l) => !l)}
					>
						toggle
					</button>
				</div>
			</>
		)
	},
}

export const LoadingComponent: Story = {
	render: () => {
		const [frame, setFrame] = createSignal(0)
		return (
			<>
				<div class="oracle-box" data-freeze={FRAMES[frame()]}>
					<BarChartLoading aspectRatio="2/1" />
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-freeze"
						type="button"
						onClick={() => setFrame((f) => (f + 1) % FRAMES.length)}
					>
						freeze
					</button>
				</div>
			</>
		)
	},
}
