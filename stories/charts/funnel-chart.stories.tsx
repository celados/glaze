import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { FunnelShell } from '@celados/glaze/charts/funnel'
import { FunnelChart } from '@celados/glaze/funnel-chart'
import { createSignal } from 'solid-js'

import {
	funnelData,
	funnelDataUpdated,
} from '../../verification/charts/oracle/fixtures/funnel'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const ROWS = funnelData()
const UPDATED = funnelDataUpdated()

const meta: Meta = {
	title: 'Charts/Funnel Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Conversion Funnel"
				subtitle="Horizontal staged funnel with layered halos and hover focus."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<FunnelChart
					color="var(--chart-1)"
					data={updated() ? UPDATED : ROWS}
					layers={3}
				/>
			</ChartStage>
		)
	},
}

export const Vertical: Story = {
	render: () => (
		<ChartStage
			title="Vertical Funnel"
			subtitle="Straight-edged vertical pipeline with grid lines and grouped labels."
			narrow
			centered
		>
			<div style={{ width: '340px' }}>
				<FunnelChart
					color="var(--chart-1)"
					data={ROWS}
					edges="straight"
					grid
					labelAlign="start"
					labelLayout="grouped"
					layers={3}
					orientation="vertical"
				/>
			</div>
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => (
		<ChartStage
			title="Funnel Overlay"
			subtitle="Conversion rate from the opening stage via FunnelShell overlay."
		>
			<FunnelShell
				color="var(--chart-1)"
				data={ROWS}
				layers={3}
				overlay={(chart) => {
					const stage = () => chart.hoveredStage()
					const first = () => chart.data()[0]?.value ?? 1
					const text = () => {
						const s = stage()
						if (!s) {
							const last = chart.data()[chart.data().length - 1]
							const overall = last ? (last.value / first()) * 100 : 0
							return `${overall.toFixed(1)}% end-to-end`
						}
						return `${s.label} · ${((s.value / first()) * 100).toFixed(1)}%`
					}
					return (
						<OverlayBadge
							label={stage() ? 'Stage' : 'Conversion'}
							value={text()}
							position="bottom"
						/>
					)
				}}
			/>
		</ChartStage>
	),
}
