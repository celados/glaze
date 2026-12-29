// Glaze side of the `funnel-*` chart oracle cases (verification/charts/oracle/cases/funnel.ts): the same data and
// options as the reference files, through Glaze's FunnelChart props. `bun run chart:oracle funnel` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { FunnelChart } from '@celados/glaze/funnel-chart'
import { createSignal } from 'solid-js'

import {
	funnelData,
	funnelDataUpdated,
} from '../../verification/charts/oracle/fixtures/funnel'

import '../../verification/charts/oracle/frame.css'

const ROWS = funnelData()
const UPDATED = funnelDataUpdated()

const meta: Meta = {
	title: 'Oracle/FunnelChart',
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
					<div
						style={{
							display: 'flex',
							'justify-content': 'center',
							width: '100%',
						}}
					>
						<FunnelChart
							color="var(--chart-1)"
							data={updated() ? UPDATED : ROWS}
							layers={3}
						/>
					</div>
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

export const Vertical: Story = {
	render: () => (
		<div class="oracle-box">
			<div
				style={{
					display: 'flex',
					'justify-content': 'center',
					width: '100%',
				}}
			>
				<div style={{ width: '320px' }}>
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
			</div>
		</div>
	),
}
