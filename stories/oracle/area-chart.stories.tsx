// Glaze side of the `area-*` chart oracle cases (verification/charts/oracle/cases/area.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle area` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { AreaChart } from '@celados/glaze/area-chart'
import { createSignal } from 'solid-js'

import {
	areaRows,
	areaRowsUpdated,
} from '../../verification/charts/oracle/fixtures/area'

import '../../verification/charts/oracle/frame.css'

const ROWS = areaRows()
const UPDATED = areaRowsUpdated()

const meta: Meta = {
	title: 'Oracle/AreaChart',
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
					<AreaChart
						data={updated() ? UPDATED : ROWS}
						aspectRatio="2/1"
						grid={{ horizontal: true }}
						areas={[
							{
								dataKey: 'revenue',
								fill: 'var(--chart-line-primary)',
								fillOpacity: 0.3,
								fadeEdges: true,
							},
							{
								dataKey: 'costs',
								fill: 'var(--chart-line-secondary)',
								fillOpacity: 0.3,
								fadeEdges: true,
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
