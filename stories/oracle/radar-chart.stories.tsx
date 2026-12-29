// Glaze side of the `radar-*` chart oracle cases (verification/charts/oracle/cases/radar.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle radar` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { RadarChart } from '@celados/glaze/radar-chart'
import { createSignal } from 'solid-js'

import {
	radarData,
	radarDataUpdated,
	radarMetrics,
} from '../../verification/charts/oracle/fixtures/polar'

import '../../verification/charts/oracle/frame.css'

const METRICS = radarMetrics()
const ROWS = radarData()
const UPDATED = radarDataUpdated()

const meta: Meta = {
	title: 'Oracle/RadarChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		const [hovered, setHovered] = createSignal<number | null>(null)
		const data = () => (updated() ? UPDATED : ROWS)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							display: 'flex',
							'justify-content': 'center',
							width: '100%',
							'padding-left': '4px',
							'box-sizing': 'border-box',
							'-webkit-font-smoothing': 'antialiased',
							'text-rendering': 'optimizeLegibility',
						}}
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

export const Hover: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		const data = () => (updated() ? UPDATED : ROWS)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							display: 'flex',
							'justify-content': 'center',
							width: '100%',
							'padding-left': '4px',
							'box-sizing': 'border-box',
							'-webkit-font-smoothing': 'antialiased',
							'text-rendering': 'optimizeLegibility',
						}}
					>
						<RadarChart
							data={data()}
							metrics={METRICS}
							size={400}
							grid
							axis
							labels={{ interactive: true }}
							areas={data().map((_, index) => ({ index }))}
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
					'padding-left': '4px',
					'box-sizing': 'border-box',
					'-webkit-font-smoothing': 'antialiased',
					'text-rendering': 'optimizeLegibility',
				}}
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
			</div>
		</div>
	),
}
