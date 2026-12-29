// Glaze side of the `candlestick-*` chart oracle cases (verification/charts/oracle/cases/candlestick.ts).
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { CandlestickChart } from '@celados/glaze/candlestick-chart'
import { ChartLegend } from '@celados/glaze/chart-legend'
import { createSignal } from 'solid-js'

import {
	candlestickRows,
	candlestickRowsUpdated,
} from '../../verification/charts/oracle/fixtures/candlestick'

import '../../verification/charts/oracle/frame.css'

const ROWS = candlestickRows()
const UPDATED = candlestickRowsUpdated()
const LEGEND_ITEMS = [
	{
		label: 'Positive',
		value: 7,
		color: 'var(--color-emerald-500, oklch(69.6% 0.17 162.48))',
	},
	{
		label: 'Negative',
		value: 3,
		color: 'var(--color-red-500, oklch(63.7% 0.237 25.331))',
	},
]

const meta: Meta = {
	title: 'Oracle/CandlestickChart',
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
					<CandlestickChart
						data={updated() ? UPDATED : ROWS}
						margin={{ top: 16, right: 16, bottom: 40, left: 16 }}
						style={{ height: 320 }}
						candlestick={{ fadedOpacity: 0.25 }}
						tooltip
						xAxis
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
	render: () => {
		const [hovered, setHovered] = createSignal<number | null>(null)
		return (
			<>
				<div class="oracle-box">
					<div
						style={{
							display: 'flex',
							gap: '32px',
							'align-items': 'flex-start',
						}}
					>
						<div style={{ flex: '1', 'min-width': '0' }}>
							<CandlestickChart
								data={ROWS}
								aspectRatio="2/1"
								grid={{ horizontal: true }}
								referenceAreas={[{ y1: 105, y2: 118, strokeStyle: 'dashed' }]}
								candlestick={{ fadedOpacity: 0.25 }}
								xAxis
								yAxis
								tooltip
								legendHover={hovered()}
							/>
						</div>
						<div style={{ width: '180px' }}>
							<ChartLegend
								hoveredIndex={hovered()}
								items={LEGEND_ITEMS}
								onHover={setHovered}
								title="Direction"
							/>
						</div>
					</div>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-legend-0"
						type="button"
						onClick={() => setHovered(0)}
					>
						positive
					</button>
					<button
						id="oracle-legend-1"
						type="button"
						onClick={() => setHovered(1)}
					>
						negative
					</button>
					<button
						id="oracle-legend-none"
						type="button"
						onClick={() => setHovered(null)}
					>
						none
					</button>
				</div>
			</>
		)
	},
}
