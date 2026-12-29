'use client'
// Reference side of the `line-brush` oracle case: the brush demo (a main line chart above a brush strip), with buttons that drag the strip's window.
import {
	ChartBrush,
	ChartBrushLayout,
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	XAxis,
} from '@showcase/migrated-charts'

import { lineRows } from '../fixtures/line'
import { syntheticDrag } from '../fixtures/synthetic-drag'

const ROWS = lineRows() as unknown as Record<string, unknown>[]
const STRIP_MARGIN = { top: 4, right: 40, bottom: 4, left: 40 }

export default function LineBrush() {
	return (
		<>
			<div className="oracle-box">
				<div style={{ height: 360, minHeight: 0 }}>
					<ChartBrushLayout
						brushStrip={(layout) => (
							<LineChart
								animationDuration={0}
								className="size-full"
								data={ROWS}
								margin={STRIP_MARGIN}
								status="ready"
								style={{ aspectRatio: 'unset', height: '100%' }}
							>
								<Line
									animate={false}
									dataKey="users"
									fadeEdges
									showHighlight={false}
									stroke="var(--chart-line-primary)"
									strokeWidth={2}
								/>
								<ChartBrush
									initialSelection={layout.brushSelection ?? undefined}
									onSelectionChange={layout.onBrushSelectionChange}
									selectionPattern={{
										color: 'var(--chart-1)',
										preset: 'diagonal',
									}}
								/>
							</LineChart>
						)}
						data={ROWS}
						enabled
						height={72}
					>
						{(layout) => (
							<LineChart
								className="size-full"
								data={ROWS}
								style={{ aspectRatio: 'unset', height: '100%' }}
								tweenYDomainOnXDomainChange
								xDomain={layout.xDomain}
								xDomainSlotCount={layout.xDomainSlotCount}
								yDomainTween
							>
								<Grid horizontal stroke="var(--chart-grid)" />
								<Line
									dataKey="users"
									fadeEdges
									stroke="var(--chart-line-primary)"
									strokeWidth={2}
								/>
								<XAxis />
								<ChartTooltip />
							</LineChart>
						)}
					</ChartBrushLayout>
				</div>
			</div>
			<div className="oracle-controls">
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
	)
}
