import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { RadarShell, radarTable } from '@celados/glaze/charts/radar'
import { RadarChart } from '@celados/glaze/radar-chart'
import { createMemo, createSignal } from 'solid-js'

import {
	radarData,
	radarDataUpdated,
	radarMetrics,
} from '../../verification/charts/oracle/fixtures/polar'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const METRICS = radarMetrics()
const ROWS = radarData()
const UPDATED = radarDataUpdated()

const meta: Meta = {
	title: 'Charts/Radar Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		const [hovered, setHovered] = createSignal<number | null>(null)
		const data = () => (updated() ? UPDATED : ROWS)
		return (
			<ChartStage
				title="Multi-Metric Comparison"
				subtitle="Interactive radar spokes with hover dimming and dataset updates."
				narrow
				centered
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<RadarChart
					data={data()}
					metrics={METRICS}
					size={400}
					hoveredIndex={hovered()}
					onHoverChange={setHovered}
					grid
					axis
					labels={{ interactive: true }}
					areas={data().map((_, index) => ({ index }))}
				/>
			</ChartStage>
		)
	},
}

export const Fluid: Story = {
	render: () => (
		<ChartStage
			title="Fluid Container"
			subtitle="Resizes automatically when width is driven by its container."
			narrow
			centered
		>
			<div style={{ width: '360px' }}>
				<RadarChart
					data={ROWS}
					metrics={METRICS}
					grid
					axis
					labels
					areas={ROWS.map((_, index) => ({ index }))}
				/>
			</div>
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			radarTable({
				grid: true,
				axis: true,
				labels: { interactive: true },
				areas: ROWS.map((_, index) => ({ index })),
			}),
		)
		return (
			<ChartStage
				title="Radar Overlay"
				subtitle="Active series readout rendered through RadarShell overlay."
				narrow
				centered
			>
				<RadarShell
					data={ROWS}
					metrics={METRICS}
					size={400}
					table={table()}
					overlay={(chart) => {
						const series = () => chart.hoveredSeries()
						return (
							<OverlayBadge
								label={series() ? 'Focused' : 'Series'}
								value={series()?.label ?? `${chart.data().length} compared`}
								position="bottom"
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
