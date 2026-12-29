// Chart demos that the e2e specs drive. The chart oracle's `stat-and-profit` cases (verification/charts/oracle/cases/stat-and-profit.ts)
// also render these stories, so their frame stays the oracle's `.oracle-box`.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ProfitLossLine } from '@celados/glaze/profit-loss-line'
import { StatFlow } from '@celados/glaze/stat-flow'
import { button } from '@celados/glaze/stylex/button'
import { createSignal } from 'solid-js'

import {
	initialRequests,
	profitLossGrid,
	profitLossRows,
	updatedRequests,
} from '../../verification/charts/oracle/fixtures/stat-and-profit'

import '../../verification/charts/oracle/frame.css'
import './stat-and-profit.css'

export default {
	title: 'Charts/StatAndProfit',
	parameters: { layout: 'fullscreen' },
} satisfies Meta

export const Stat: StoryObj = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box stat-and-profit-oracle">
					<StatFlow
						value={updated() ? updatedRequests : initialRequests}
						label="Requests"
					/>
				</div>
				<div class="oracle-controls">
					<button
						{...button()}
						id="oracle-update"
						type="button"
						onClick={() => setUpdated((value) => !value)}
					>
						Update data
					</button>
				</div>
			</>
		)
	},
}

export const Profit: StoryObj = {
	render: () => (
		<div class="oracle-box stat-and-profit-oracle">
			<ProfitLossLine
				data={profitLossRows}
				line={{ dataKey: 'pnl' }}
				grid={profitLossGrid}
				xAxis
				ariaLabel="Profit and loss by day"
				tooltip={{ showDatePill: false }}
			/>
		</div>
	),
}
