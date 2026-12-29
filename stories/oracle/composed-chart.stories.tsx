// Glaze side of the `composed-*` chart oracle cases (verification/charts/oracle/cases/composed.ts).
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ChartLegend } from '@celados/glaze/chart-legend'
import { ComposedChart } from '@celados/glaze/composed-chart'
import { curveCatmullRom } from 'd3-shape'
import { createSignal } from 'solid-js'

import {
	composedRows,
	composedRowsUpdated,
} from '../../verification/charts/oracle/fixtures/composed'

import '../../verification/charts/oracle/frame.css'

const smoothCurve = curveCatmullRom.alpha(0.42)
const ROWS = composedRows()
const UPDATED = composedRowsUpdated()
const STACKED_ROWS = ROWS.slice(0, 14)

const LEGEND_ITEMS = [
	{ label: 'Units', value: 100, color: 'var(--chart-3)' },
	{ label: 'Run Rate', value: 100, color: 'var(--chart-4)' },
	{ label: 'Revenue', value: 100, color: 'var(--chart-1)' },
]

const meta: Meta = {
	title: 'Oracle/ComposedChart',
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
	render: () => {
		const [hovered, setHovered] = createSignal<number | null>(null)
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
							<ComposedChart
								aspectRatio="2 / 1"
								data={STACKED_ROWS}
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
						</div>
						<div style={{ width: '180px' }}>
							<ChartLegend
								hoveredIndex={hovered()}
								items={LEGEND_ITEMS}
								onHover={setHovered}
								title="Series"
							/>
						</div>
					</div>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-legend-0"
						type="button"
						onClick={() => setHovered(0)}
					>
						units
					</button>
					<button
						id="oracle-legend-2"
						type="button"
						onClick={() => setHovered(2)}
					>
						revenue
					</button>
					<button
						id="oracle-legend-none"
						type="button"
						onClick={() => setHovered(null)}
					>
						none
					</button>
				</div>
			</>
		)
	},
}
