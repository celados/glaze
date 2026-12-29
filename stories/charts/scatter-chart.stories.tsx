import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { PlotOverlay } from '@celados/glaze/charts/kit'
import { ScatterShell, scatterTable } from '@celados/glaze/charts/scatter'
import { ScatterChart } from '@celados/glaze/scatter-chart'
import { createMemo, createSignal, Show } from 'solid-js'

import {
	scatterRows,
	scatterRowsUpdated,
} from '../../verification/charts/oracle/fixtures/scatter'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const ROWS = scatterRows()
const UPDATED = scatterRowsUpdated()

const meta: Meta = {
	title: 'Charts/Scatter Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Sessions and Conversions"
				subtitle="Time-series scatter chart with staggered entrance and column focus."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<ScatterChart
					data={updated() ? UPDATED : ROWS}
					aspectRatio="2/1"
					grid={{ horizontal: true }}
					series={[{ dataKey: 'sessions' }, { dataKey: 'conversions' }]}
					xAxis
					tooltip
				/>
			</ChartStage>
		)
	},
}

export const Styled: Story = {
	render: () => (
		<ChartStage
			title="Styled Points"
			subtitle="Vertical y-gradient fill, custom radius and stroke outlines."
		>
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
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			scatterTable({
				grid: { horizontal: true },
				series: [
					{ dataKey: 'sessions', radius: 5 },
					{ dataKey: 'conversions' },
				],
				xAxis: true,
				yAxis: true,
				tooltip: true,
			}),
		)
		return (
			<ChartStage
				title="Scatter Overlay"
				subtitle="Plot-space focus ring and count readout via ScatterShell overlay."
			>
				<ScatterShell
					data={ROWS}
					aspectRatio="2/1"
					table={table()}
					overlay={(chart) => {
						const td = () => chart.tooltipData()
						return (
							<>
								<PlotOverlay margin={chart.margin()}>
									<Show when={td()}>
										{(active) => (
											<circle
												cx={active().x}
												cy={active().yPositions.sessions ?? 0}
												r={11}
												fill="none"
												stroke="var(--chart-1)"
												stroke-dasharray="3 2"
												stroke-width={1.5}
											/>
										)}
									</Show>
								</PlotOverlay>
								<OverlayBadge
									label={td() ? 'Focused sessions' : 'Observations'}
									value={
										td()
											? Number(td()!.point.sessions).toLocaleString('en-US')
											: `${chart.data().length} pts`
									}
								/>
							</>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
