import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { CandlestickChart } from '@celados/glaze/candlestick-chart'
import { ChartLegend } from '@celados/glaze/chart-legend'
import {
	CandlestickShell,
	candlestickTable,
} from '@celados/glaze/charts/candlestick'
import { PlotOverlay } from '@celados/glaze/charts/kit'
import { createMemo, createSignal, Show } from 'solid-js'

import {
	candlestickRows,
	candlestickRowsUpdated,
} from '../../verification/charts/oracle/fixtures/candlestick'
import {
	ChartButton,
	ChartSplit,
	ChartStage,
	OverlayBadge,
} from './chart-stage'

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
	title: 'Charts/Candlestick Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="OHLC Price Action"
				subtitle="Open, high, low and close candles with split-from-center entrance."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<CandlestickChart
					data={updated() ? UPDATED : ROWS}
					margin={{ top: 16, right: 16, bottom: 40, left: 16 }}
					style={{ height: 320 }}
					candlestick={{ fadedOpacity: 0.25 }}
					tooltip
					xAxis
				/>
			</ChartStage>
		)
	},
}

export const Styled: Story = {
	render: () => {
		const [hovered, setHovered] = createSignal<number | null>(null)
		return (
			<ChartStage
				title="Reference Band and Direction Legend"
				subtitle="Support/resistance band with interactive positive/negative dimming."
			>
				<ChartSplit
					side={
						<ChartLegend
							hoveredIndex={hovered()}
							items={LEGEND_ITEMS}
							onHover={setHovered}
							title="Direction"
						/>
					}
				>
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
				</ChartSplit>
			</ChartStage>
		)
	},
}

export const Overlay: Story = {
	render: () => {
		const lastClose = ROWS[ROWS.length - 1]?.close ?? 0
		const table = createMemo(() =>
			candlestickTable({
				grid: { horizontal: true },
				candlestick: { fadedOpacity: 0.25 },
				xAxis: true,
				yAxis: true,
				tooltip: true,
			}),
		)
		return (
			<ChartStage
				title="Candlestick Overlay"
				subtitle="Last-close reference line and hovered OHLC readout via CandlestickShell overlay."
			>
				<CandlestickShell
					data={ROWS}
					aspectRatio="2/1"
					table={table()}
					overlay={(chart) => {
						const closeY = () => chart.yScale()(lastClose)
						const candle = () => chart.hoveredCandle()
						return (
							<>
								<PlotOverlay margin={chart.margin()}>
									<Show
										when={chart.innerWidth() > 0 && Number.isFinite(closeY())}
									>
										<line
											x1={0}
											x2={chart.innerWidth()}
											y1={closeY()}
											y2={closeY()}
											stroke="var(--chart-1)"
											stroke-dasharray="4 3"
											stroke-width={1.25}
										/>
									</Show>
								</PlotOverlay>
								<OverlayBadge
									label={candle() ? 'Close' : 'Last close'}
									value={`$${(candle()?.close ?? lastClose).toFixed(2)}`}
								/>
							</>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
