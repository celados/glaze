// Glaze side of the `line-*` feature oracle cases (verification/charts/oracle/cases/line-features.ts): the line demo pages' utilities
// (event markers, point markers, reference area, projection) through Glaze's data props.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ChartLegend } from '@celados/glaze/chart-legend'
import { LineChart } from '@celados/glaze/line-chart'
import { buildProjectionPath } from '@celados/glaze/projection-path'
import { createSignal } from 'solid-js'

import {
	demoMarkers,
	docsMarkers,
	lineRows,
} from '../../verification/charts/oracle/fixtures/line'
import { syntheticDrag } from '../../verification/charts/oracle/fixtures/synthetic-drag'

import '../../verification/charts/oracle/frame.css'

const ROWS = lineRows()

const meta: Meta = {
	title: 'Oracle/LineChartFeatures',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

const users = { dataKey: 'users', stroke: 'var(--chart-line-primary)' }
const pageviews = {
	dataKey: 'pageviews',
	stroke: 'var(--chart-line-secondary)',
}

export const Markers: Story = {
	render: () => (
		<div class="oracle-box">
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				lines={[users, pageviews]}
				xAxis
				tooltip
				chartMarkers={[{ items: docsMarkers() }]}
			/>
		</div>
	),
}

export const SeriesMarkers: Story = {
	render: () => (
		<div class="oracle-box">
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				lines={[
					{
						...users,
						showMarkers: true,
						markers: { radius: 5, fill: 'var(--chart-line-primary)' },
						dashFromIndex: 22,
						dashArray: '6,4',
					},
					pageviews,
				]}
				xAxis
				tooltip
				chartMarkers={[{ items: demoMarkers() }]}
			/>
		</div>
	),
}

export const ReferenceArea: Story = {
	render: () => (
		<div class="oracle-box">
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				referenceAreas={[
					{ y1: 1200, y2: 1800, showMarkers: true, strokeStyle: 'dashed' },
				]}
				lines={[users]}
				xAxis
				tooltip
			/>
		</div>
	),
}

const projection = (mode: 'target' | 'auto') =>
	buildProjectionPath({
		sourceData: ROWS as unknown as Record<string, unknown>[],
		seriesKey: 'users',
		mode,
		...(mode === 'target' ? { endValue: 301 } : { autoMethod: 'lastSegment' }),
		pathDensity: 'endpoints',
		horizonPoints: 6,
	})

const projectionLine = (data: ReturnType<typeof projection>) => ({
	curveKind: 'bezier' as const,
	data,
	gradientEnd: 'var(--chart-5)',
	gradientStart: 'var(--chart-3)',
	showEndMarker: true,
	stroke: 'var(--chart-3)',
	strokeDasharray: '1,4',
	strokeStyle: 'gradient' as const,
	strokeWidth: 2,
})

export const Projection: Story = {
	render: () => (
		<div class="oracle-box">
			<LineChart
				data={ROWS}
				aspectRatio="2/1"
				grid={{ horizontal: true }}
				lines={[users]}
				terminalMarkers={[
					{ dataKey: 'users', ringGap: 6, stroke: 'var(--chart-1)' },
				]}
				projectionLines={[
					projectionLine(projection('target')),
					projectionLine(projection('auto')),
				]}
				xAxis
				tooltip
			/>
		</div>
	),
}

export const Segment: Story = {
	render: () => (
		<>
			<div class="oracle-box">
				<LineChart
					data={ROWS}
					aspectRatio="2/1"
					grid={{ horizontal: true }}
					lines={[users]}
					xAxis
					tooltip
					segment
				/>
			</div>
			<div class="oracle-controls">
				<button
					id="oracle-drag"
					type="button"
					onClick={() => syntheticDrag(0, [0.3, 0.5], [0.7, 0.5])}
				>
					drag
				</button>
			</div>
		</>
	),
}

const LEGEND_ITEMS = [
	{ label: 'Users', value: 100, color: 'var(--chart-line-primary)' },
	{ label: 'Pageviews', value: 100, color: 'var(--chart-line-secondary)' },
]

export const Legend: Story = {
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
							<LineChart
								data={ROWS}
								aspectRatio="2/1"
								grid={{ horizontal: true }}
								lines={[
									{
										...users,
										showMarkers: true,
										markers: { radius: 5, fill: 'var(--chart-line-primary)' },
										dashFromIndex: 22,
										dashArray: '6,4',
									},
									pageviews,
								]}
								xAxis
								tooltip
								chartMarkers={[{ items: demoMarkers() }]}
								legendHover={hovered()}
							/>
						</div>
						<div style={{ width: '200px' }}>
							<ChartLegend
								hoveredIndex={hovered()}
								items={LEGEND_ITEMS}
								onHover={setHovered}
								title="Series"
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
						users
					</button>
					<button
						id="oracle-legend-1"
						type="button"
						onClick={() => setHovered(1)}
					>
						pageviews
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
