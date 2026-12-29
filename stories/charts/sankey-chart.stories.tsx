import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { SankeyShell, sankeyTable } from '@celados/glaze/charts/sankey'
import { SankeyChart } from '@celados/glaze/sankey-chart'
import { createMemo, createSignal } from 'solid-js'

import {
	sankeyCompactData,
	sankeyData,
	sankeyDataUpdated,
} from '../../verification/charts/oracle/fixtures/sankey'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const BASE = sankeyData()
const UPDATED = sankeyDataUpdated()
const COMPACT = sankeyCompactData()

const meta: Meta = {
	title: 'Charts/Sankey Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Traffic Flow"
				subtitle="Vertical-labeled Sankey diagram with connected-path hover dimming."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<SankeyChart
					aspectRatio="4 / 3"
					data={updated() ? UPDATED : BASE}
					link
					node={{ labelOrientation: 'vertical', lineCap: 4 }}
					nodePadding={24}
					nodeWidth={16}
					tooltip
				/>
			</ChartStage>
		)
	},
}

export const Horizontal: Story = {
	render: () => (
		<ChartStage
			title="Compact Horizontal Labels"
			subtitle="Default horizontal node labels on a compact flow graph."
		>
			<SankeyChart data={COMPACT} link node tooltip />
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			sankeyTable({
				link: true,
				node: { labelOrientation: 'vertical', lineCap: 4 },
				tooltip: true,
			}),
		)
		return (
			<ChartStage
				title="Sankey Overlay"
				subtitle="Hovered node or link summary via SankeyShell overlay."
			>
				<SankeyShell
					aspectRatio="4 / 3"
					data={BASE}
					nodePadding={24}
					nodeWidth={16}
					table={table()}
					overlay={(chart) => {
						const summary = () => {
							const n = chart.hoveredNode()
							if (n) return { label: 'Node', value: n.name }
							const l = chart.hoveredLink()
							if (l) {
								const src = chart.nodes()[l.source]?.name ?? 'Source'
								const dst = chart.nodes()[l.target]?.name ?? 'Target'
								return {
									label: 'Flow',
									value: `${src} → ${dst} (${l.value.toLocaleString('en-US')})`,
								}
							}
							return {
								label: 'Graph',
								value: `${chart.nodes().length} nodes · ${chart.links().length} links`,
							}
						}
						return (
							<OverlayBadge label={summary().label} value={summary().value} />
						)
					}}
				/>
			</ChartStage>
		)
	},
}
