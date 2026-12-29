// Glaze side of the `choropleth-*` chart oracle cases (verification/charts/oracle/cases/choropleth.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle choropleth` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ChoroplethChart } from '@celados/glaze/choropleth-chart'
import { createSignal } from 'solid-js'

import {
	CHOROPLETH_VALUES,
	CHOROPLETH_VALUES_UPDATED,
	WORLD_COUNTRIES,
} from '../../verification/charts/oracle/fixtures/choropleth'

import '../../verification/charts/oracle/frame.css'

const meta: Meta = {
	title: 'Oracle/ChoroplethChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => (
		<div class="oracle-box">
			<ChoroplethChart
				aspectRatio="16 / 9"
				data={WORLD_COUNTRIES}
				feature={{ fill: 'var(--chart-scale-03)' }}
				tooltip
				zoomEnabled
			/>
		</div>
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
			<>
				<div class="oracle-box">
					<ChoroplethChart
						aspectRatio="16 / 9"
						data={WORLD_COUNTRIES}
						feature={featureProps()}
						graticule
						tooltip={tooltipProps()}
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
