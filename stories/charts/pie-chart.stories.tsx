import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { PieShell, pieTable } from '@celados/glaze/charts/pie'
import { PieChart } from '@celados/glaze/pie-chart'
import { createMemo, createSignal } from 'solid-js'

import {
	pieData,
	pieDataUpdated,
} from '../../verification/charts/oracle/fixtures/polar'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const ROWS = pieData()
const UPDATED = pieDataUpdated()

const CURRENCY = {
	style: 'currency' as const,
	currency: 'USD',
	maximumFractionDigits: 0,
}

const meta: Meta = {
	title: 'Charts/Pie Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Pie Chart"
				subtitle="Solid pie with hover pop-out and animated dataset updates."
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
				<PieChart data={updated() ? UPDATED : ROWS} size={280} />
			</ChartStage>
		)
	},
}

export const Donut: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Donut with Center Metric"
				subtitle="Rounded slices, center total and per-slice hover effects."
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
				<PieChart
					center={{ defaultLabel: 'Total sales', formatOptions: CURRENCY }}
					cornerRadius={4}
					data={updated() ? UPDATED : ROWS}
					innerRadius={80}
					padAngle={0.02}
					size={280}
					slices={[
						{ index: 1, hoverEffect: 'grow' },
						{ index: 2, hoverEffect: 'none' },
						{ index: 3, hoverOffset: 16 },
					]}
				/>
			</ChartStage>
		)
	},
}

export const Fluid: Story = {
	render: () => (
		<ChartStage
			title="Fluid Container"
			subtitle="Omitting size lets the donut measure and fill its container."
			narrow
			centered
		>
			<div style={{ width: '360px' }}>
				<PieChart data={ROWS} innerRadius={60} />
			</div>
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			pieTable({
				center: { defaultLabel: 'Total sales', formatOptions: CURRENCY },
			}),
		)
		return (
			<ChartStage
				title="Pie Overlay"
				subtitle="Live share percentage readout via PieShell overlay."
				narrow
				centered
			>
				<PieShell
					data={ROWS}
					innerRadius={80}
					cornerRadius={4}
					padAngle={0.02}
					size={300}
					table={table()}
					overlay={(chart) => {
						const slice = () => chart.hoveredSlice()
						const share = () => {
							const s = slice()
							const total = chart.totalValue()
							if (!s || total === 0) return `${chart.data().length} slices`
							return `${s.label} · ${((s.value / total) * 100).toFixed(1)}%`
						}
						return (
							<OverlayBadge
								label={slice() ? 'Share' : 'Segments'}
								value={share()}
								position="bottom"
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
