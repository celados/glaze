// Glaze side of the `line-brush` oracle case (verification/charts/oracle/cases/line-brush.ts): the brush demo, a main line chart above a brush strip.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { ChartBrushLayout } from '@celados/glaze/chart-brush-layout'
import { LineChart } from '@celados/glaze/line-chart'

import { lineRows } from '../../verification/charts/oracle/fixtures/line'
import { syntheticDrag } from '../../verification/charts/oracle/fixtures/synthetic-drag'

import '../../verification/charts/oracle/frame.css'

const ROWS = lineRows()
const STRIP_MARGIN = { top: 4, right: 40, bottom: 4, left: 40 }

const meta: Meta = {
	title: 'Oracle/LineChartBrush',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Brush: Story = {
	render: () => (
		<>
			<div class="oracle-box">
				<div style={{ height: '360px', 'min-height': '0' }}>
					<ChartBrushLayout
						data={ROWS}
						enabled
						height={72}
						brushStrip={(layout) => (
							<LineChart
								animationDuration={0}
								data={ROWS}
								margin={STRIP_MARGIN}
								status="ready"
								style={{ aspectRatio: 'unset', height: '100%' }}
								lines={[
									{
										animate: false,
										dataKey: 'users',
										fadeEdges: true,
										showHighlight: false,
										stroke: 'var(--chart-line-primary)',
										strokeWidth: 2,
									},
								]}
								brush={{
									get initialSelection() {
										return layout.brushSelection
									},
									onSelectionChange: layout.onBrushSelectionChange,
									selectionPattern: { color: 'var(--chart-1)' },
								}}
							/>
						)}
					>
						{(layout) => (
							<LineChart
								data={ROWS}
								style={{ aspectRatio: 'unset', height: '100%' }}
								xDomain={layout.xDomain}
								xDomainSlotCount={layout.xDomainSlotCount}
								yDomainTween
								grid={{ horizontal: true, stroke: 'var(--chart-grid)' }}
								lines={[
									{
										dataKey: 'users',
										fadeEdges: true,
										stroke: 'var(--chart-line-primary)',
										strokeWidth: 2,
									},
								]}
								xAxis
								tooltip
							/>
						)}
					</ChartBrushLayout>
				</div>
			</div>
			<div class="oracle-controls">
				<button
					id="oracle-resize"
					type="button"
					onClick={() => syntheticDrag(1, [0.95, 0.5], [0.55, 0.5])}
				>
					resize
				</button>
				<button
					id="oracle-move"
					type="button"
					onClick={() => syntheticDrag(1, [0.3, 0.5], [0.55, 0.5])}
				>
					move
				</button>
			</div>
		</>
	),
}
