import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import {
	ChoroplethShell,
	choroplethTable,
} from '@celados/glaze/charts/choropleth'
import { ChoroplethChart } from '@celados/glaze/choropleth-chart'
import { createMemo, createSignal } from 'solid-js'

import {
	CHOROPLETH_VALUES,
	CHOROPLETH_VALUES_UPDATED,
	WORLD_COUNTRIES,
} from '../../verification/charts/oracle/fixtures/choropleth'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const meta: Meta = {
	title: 'Charts/Choropleth Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => (
		<ChartStage
			title="World Map (Zoomable)"
			subtitle="Drag to pan and scroll to zoom across GeoJSON countries."
		>
			<ChoroplethChart
				aspectRatio="16 / 9"
				data={WORLD_COUNTRIES}
				feature={{ fill: 'var(--chart-scale-03)' }}
				tooltip
				zoomEnabled
			/>
		</ChartStage>
	),
}

export const Shaded: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		const values = () =>
			updated() ? CHOROPLETH_VALUES_UPDATED : CHOROPLETH_VALUES
		const featureProps = () => {
			const map = values()
			return {
				getFeatureColor: (feat: {
					readonly properties?: { readonly name?: string } | null
				}) => {
					const v = map[feat.properties?.name ?? ''] ?? 0
					if (v >= 200) return 'var(--chart-scale-05)'
					if (v >= 140) return 'var(--chart-scale-04)'
					if (v >= 80) return 'var(--chart-scale-03)'
					return 'var(--chart-scale-02)'
				},
			}
		}
		const tooltipProps = () => {
			const map = values()
			return {
				getFeatureValue: (feat: {
					readonly properties?: { readonly name?: string } | null
				}) => map[feat.properties?.name ?? ''],
				valueLabel: 'Users',
			}
		}
		return (
			<ChartStage
				title="Shaded Regions with Graticule"
				subtitle="Data-driven country fills, latitude/longitude grid and value tooltips."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<ChoroplethChart
					aspectRatio="16 / 9"
					data={WORLD_COUNTRIES}
					feature={featureProps()}
					graticule
					tooltip={tooltipProps()}
				/>
			</ChartStage>
		)
	},
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			choroplethTable({
				feature: {
					getFeatureColor: (feat) => {
						const v = CHOROPLETH_VALUES[feat.properties?.name ?? ''] ?? 0
						if (v >= 200) return 'var(--chart-scale-05)'
						if (v >= 140) return 'var(--chart-scale-04)'
						if (v >= 80) return 'var(--chart-scale-03)'
						return 'var(--chart-scale-02)'
					},
				},
				graticule: true,
				tooltip: {
					getFeatureValue: (feat) =>
						CHOROPLETH_VALUES[feat.properties?.name ?? ''],
					valueLabel: 'Users',
				},
			}),
		)
		return (
			<ChartStage
				title="Choropleth Overlay"
				subtitle="Live zoom factor and hovered country via ChoroplethShell overlay."
			>
				<ChoroplethShell
					aspectRatio="16 / 9"
					data={WORLD_COUNTRIES}
					zoomEnabled
					table={table()}
					overlay={(chart) => {
						const feat = () => chart.hoveredFeature()
						const zoom = () => chart.zoomTransform().k
						return (
							<OverlayBadge
								label={feat() ? 'Region' : 'Zoom'}
								value={feat()?.properties?.name ?? `${zoom().toFixed(2)}×`}
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
