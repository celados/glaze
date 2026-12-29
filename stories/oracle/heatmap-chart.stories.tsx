// Glaze side of the `heatmap-*` chart oracle cases (verification/charts/oracle/cases/heatmap.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle heatmap` compares them.
import type { HeatmapLevelStyles } from '@celados/glaze/heatmap-chart'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import {
	HEATMAP_DEFAULT_LEVEL_STYLES,
	HeatmapChart,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
} from '@celados/glaze/heatmap-chart'
import { createSignal } from 'solid-js'

import { heatmapData } from '../../verification/charts/oracle/fixtures/heatmap'

import '../../verification/charts/oracle/frame.css'

const COLUMNS = heatmapData(52)
const COLUMNS_26 = heatmapData(26)
const LEVEL_STYLES: HeatmapLevelStyles = [
	HEATMAP_DEFAULT_LEVEL_STYLES[0],
	HEATMAP_DEFAULT_LEVEL_STYLES[1],
	{
		...HEATMAP_DEFAULT_LEVEL_STYLES[2],
		fillMode: 'pattern',
		pattern: 'diagonal',
	},
	HEATMAP_DEFAULT_LEVEL_STYLES[3],
	HEATMAP_DEFAULT_LEVEL_STYLES[4],
]

const meta: Meta = {
	title: 'Oracle/HeatmapChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => (
		<div class="oracle-box">
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<div
						style={{
							display: 'flex',
							width: '100%',
							'flex-direction': 'column',
							'align-items': 'stretch',
							gap: '12px',
						}}
					>
						<HeatmapChart
							cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
							data={COLUMNS}
							layout="fluid"
							tooltip={{ instant: true }}
							xAxis
							yAxis
						/>
						<HeatmapLegend inactiveOpacity={1} inactiveScale={1} />
					</div>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</div>
	),
}

export const Dimming: Story = {
	render: () => (
		<div class="oracle-box">
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<div
						style={{
							display: 'flex',
							width: '100%',
							'flex-direction': 'column',
							'align-items': 'stretch',
							gap: '12px',
						}}
					>
						<HeatmapChart
							cells={{ activeScale: 1.15, inactiveOpacity: 0.3 }}
							data={COLUMNS_26}
							layout="fluid"
							tooltip
							xAxis
							yAxis
						/>
						<HeatmapLegend inactiveOpacity={0.3} />
					</div>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</div>
	),
}

export const Loading: Story = {
	render: () => {
		const [ready, setReady] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
					<HeatmapChart
						animate={ready()}
						cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
						data={COLUMNS}
						layout="fluid"
						status={ready() ? 'ready' : 'loading'}
						tooltip={{ instant: true }}
						xAxis
						yAxis
					/>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-update"
						type="button"
						onClick={() => setReady((r) => !r)}
					>
						ready
					</button>
				</div>
			</>
		)
	},
}

export const Separators: Story = {
	render: () => (
		<div class="oracle-box">
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<div
						style={{
							display: 'flex',
							width: '100%',
							'flex-direction': 'column',
							'align-items': 'stretch',
							gap: '12px',
						}}
					>
						<HeatmapChart
							cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
							data={COLUMNS}
							layout="fluid"
							levelStyles={LEVEL_STYLES}
							separator={{
								gradient: {
									from: 'var(--chart-label)',
									fromOpacity: 0,
									to: 'var(--chart-label)',
									toOpacity: 0,
									via: 'var(--chart-label)',
									viaOpacity: 0.45,
								},
								groupBy: 'quarter',
								showLabels: true,
								spacing: 12,
							}}
							tooltip={{ instant: true }}
							xAxis
							yAxis={{ labelFormat: 'initial', tickFilter: 'all' }}
						/>
						<HeatmapLegend
							inactiveOpacity={1}
							inactiveScale={1}
							levelStyles={LEVEL_STYLES}
							variant="gradient"
						/>
					</div>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</div>
	),
}
