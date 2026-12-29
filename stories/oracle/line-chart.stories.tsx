// Glaze side of the `line-*` chart oracle cases (verification/charts/oracle/cases/line.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle line` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { LineChart } from '@celados/glaze/line-chart'
import { createSignal } from 'solid-js'

import {
	areaRows,
	areaRowsUpdated,
} from '../../verification/charts/oracle/fixtures/area'

import '../../verification/charts/oracle/frame.css'

const ROWS = areaRows()
const UPDATED = areaRowsUpdated()

const meta: Meta = {
	title: 'Oracle/LineChart',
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
					<LineChart
						data={updated() ? UPDATED : ROWS}
						aspectRatio="2/1"
						grid={{ horizontal: true }}
						lines={[
							{ dataKey: 'revenue' },
							{ dataKey: 'costs', stroke: 'var(--chart-line-secondary)' },
						]}
						xAxis
						yAxis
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
