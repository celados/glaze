// Glaze side of the `sankey-*` chart oracle cases (verification/charts/oracle/cases/sankey.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle sankey` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { SankeyChart } from '@celados/glaze/sankey-chart'
import { createSignal } from 'solid-js'

import {
	sankeyCompactData,
	sankeyData,
	sankeyDataUpdated,
} from '../../verification/charts/oracle/fixtures/sankey'

import '../../verification/charts/oracle/frame.css'

const BASE = sankeyData()
const UPDATED = sankeyDataUpdated()
const COMPACT = sankeyCompactData()

const meta: Meta = {
	title: 'Oracle/SankeyChart',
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
					<SankeyChart
						aspectRatio="16 / 9"
						data={updated() ? UPDATED : BASE}
						link
						node={{ labelOrientation: 'vertical', lineCap: 4 }}
						nodePadding={24}
						nodeWidth={16}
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

export const Horizontal: Story = {
	render: () => (
		<div class="oracle-box">
			<SankeyChart data={COMPACT} link node tooltip />
		</div>
	),
}
