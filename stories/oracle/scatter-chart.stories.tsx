// Glaze side of the `scatter-*` chart oracle cases (verification/charts/oracle/cases/scatter.ts).
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ScatterChart } from '@celados/glaze/scatter-chart'
import { createSignal } from 'solid-js'

import {
	scatterRows,
	scatterRowsUpdated,
} from '../../verification/charts/oracle/fixtures/scatter'

import '../../verification/charts/oracle/frame.css'

const ROWS = scatterRows()
const UPDATED = scatterRowsUpdated()

const meta: Meta = {
	title: 'Oracle/ScatterChart',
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
					<ScatterChart
						data={updated() ? UPDATED : ROWS}
						aspectRatio="2/1"
						grid={{ horizontal: true }}
						series={[{ dataKey: 'sessions' }, { dataKey: 'conversions' }]}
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

export const Styled: Story = {
	render: () => (
		<div class="oracle-box">
			<ScatterChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				series={[
					{
						dataKey: 'sessions',
						radius: 6,
						outlineWidth: 1,
						yGradient: true,
					},
					{
						dataKey: 'conversions',
						fill: 'var(--chart-2)',
						stroke: 'var(--chart-1)',
						fadeOnHover: false,
					},
				]}
				xAxis
				yAxis
				tooltip
			/>
		</div>
	),
}
