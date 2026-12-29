// Glaze side of the `area-*` feature oracle cases (verification/charts/oracle/cases/area-features.ts): the pattern-area demo and a patterned background.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { AreaChart } from '@celados/glaze/area-chart'

import { areaRows } from '../../verification/charts/oracle/fixtures/area'

import '../../verification/charts/oracle/frame.css'

const ROWS = areaRows()

const meta: Meta = {
	title: 'Oracle/AreaChartFeatures',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Pattern: Story = {
	render: () => (
		<div class="oracle-box">
			<AreaChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				patternAreas={[
					{
						dataKey: 'revenue',
						patternPreset: 'diagonal',
						patternColor: 'var(--chart-1)',
					},
				]}
				areas={[{ dataKey: 'revenue', fillOpacity: 0, strokeWidth: 2.5 }]}
				xAxis
				tooltip
			/>
		</div>
	),
}

export const Background: Story = {
	render: () => (
		<div class="oracle-box">
			<AreaChart
				data={ROWS}
				aspectRatio="2/1"
				background={{ pattern: 'dots', color: 'var(--chart-grid)' }}
				grid={{ horizontal: true }}
				areas={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						fillOpacity: 0.3,
						fadeEdges: true,
					},
				]}
				xAxis
				tooltip
			/>
		</div>
	),
}
