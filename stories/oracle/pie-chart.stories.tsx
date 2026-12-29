// Glaze side of the `pie-*` chart oracle cases (verification/charts/oracle/cases/pie.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle pie` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { PieChart } from '@celados/glaze/pie-chart'
import { createSignal } from 'solid-js'

import {
	pieData,
	pieDataUpdated,
} from '../../verification/charts/oracle/fixtures/polar'

import '../../verification/charts/oracle/frame.css'

const ROWS = pieData()
const UPDATED = pieDataUpdated()

const meta: Meta = {
	title: 'Oracle/PieChart',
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
						data-gc-kit=""
						style={{
							display: 'flex',
							'justify-content': 'center',
							width: '100%',
							'padding-left': '3px',
							'box-sizing': 'border-box',
						}}
					>
						<PieChart data={updated() ? UPDATED : ROWS} size={280} />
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

const CURRENCY = {
	style: 'currency' as const,
	currency: 'USD',
	maximumFractionDigits: 0,
}

export const Donut: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							display: 'flex',
							'justify-content': 'center',
							width: '100%',
							'padding-left': '3px',
							'box-sizing': 'border-box',
						}}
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

export const Fluid: Story = {
	render: () => (
		<div class="oracle-box">
			<div
				data-gc-kit=""
				style={{
					display: 'flex',
					'justify-content': 'center',
					width: '100%',
					'padding-left': '3px',
					'box-sizing': 'border-box',
				}}
			>
				<div style={{ width: '360px' }}>
					<PieChart data={ROWS} innerRadius={60} />
				</div>
			</div>
		</div>
	),
}
