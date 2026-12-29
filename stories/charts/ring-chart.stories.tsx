import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { RingShell, ringTable } from '@celados/glaze/charts/ring'
import { RingChart } from '@celados/glaze/ring-chart'
import { createMemo, createSignal } from 'solid-js'

import {
	ringData,
	ringDataUpdated,
} from '../../verification/charts/oracle/fixtures/polar'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const ROWS = ringData()
const UPDATED = ringDataUpdated()

const meta: Meta = {
	title: 'Charts/Ring Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Concentric Progress Rings"
				subtitle="Progress tracks per item with center total and hover focus."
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
				<RingChart
					data={updated() ? UPDATED : ROWS}
					size={320}
					center={{ defaultLabel: 'Total Sessions' }}
				/>
			</ChartStage>
		)
	},
}

export const Fluid: Story = {
	render: () => (
		<ChartStage
			title="Fluid Container"
			subtitle="Rings scale to fit their parent box when size is omitted."
			narrow
			centered
		>
			<div style={{ width: '360px' }}>
				<RingChart data={ROWS} center={{ defaultLabel: 'Total Sessions' }} />
			</div>
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			ringTable({ center: { defaultLabel: 'Total Sessions' } }),
		)
		return (
			<ChartStage
				title="Ring Overlay"
				subtitle="Completion ratio badge rendered through RingShell overlay."
				narrow
				centered
			>
				<RingShell
					data={ROWS}
					size={320}
					table={table()}
					overlay={(chart) => {
						const ring = () => chart.hoveredRing()
						const text = () => {
							const r = ring()
							if (!r)
								return `${chart.totalValue().toLocaleString('en-US')} total`
							const pct = Math.round((r.value / r.maxValue) * 100)
							return `${r.label} · ${pct}%`
						}
						return (
							<OverlayBadge
								label={ring() ? 'Goal' : 'Sessions'}
								value={text()}
								position="bottom"
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
