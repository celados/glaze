'use client'
// Reference side of `composed-stacked`: stacked SeriesBars + Line + YAxis + ChartLegend hover.
import {
	ChartLegend,
	ChartLegendHoverProvider,
	ChartTooltip,
	ComposedChart,
	Grid,
	Line,
	SeriesBar,
	XAxis,
	YAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { composedRows } from '../fixtures/composed'

const ROWS = composedRows().slice(0, 14)
const LEGEND_ITEMS = [
	{ label: 'Units', value: 100, color: 'var(--chart-3)' },
	{ label: 'Run Rate', value: 100, color: 'var(--chart-4)' },
	{ label: 'Revenue', value: 100, color: 'var(--chart-1)' },
]

export default function ComposedStacked() {
	const [hovered, setHovered] = useState<number | null>(null)
	return (
		<>
			<div className="oracle-box">
				<div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
					<div style={{ flex: 1, minWidth: 0 }}>
						<ChartLegendHoverProvider
							hoveredIndex={hovered}
							onHoverChange={setHovered}
						>
							<ComposedChart
								aspectRatio="2 / 1"
								data={ROWS}
								maxBarSize={24}
								stacked
								stackGap={2}
								xDataKey="date"
							>
								<Grid horizontal />
								<SeriesBar dataKey="units" fill="var(--chart-3)" radius={3} />
								<SeriesBar dataKey="runRate" fill="var(--chart-4)" radius={3} />
								<Line
									dataKey="revenue"
									stroke="var(--chart-1)"
									strokeWidth={2}
								/>
								<ChartTooltip />
								<XAxis numTicks={5} />
								<YAxis />
							</ComposedChart>
						</ChartLegendHoverProvider>
					</div>
					<div style={{ width: 180 }}>
						<ChartLegend
							hoveredIndex={hovered}
							items={LEGEND_ITEMS}
							onHover={setHovered}
							title="Series"
						/>
					</div>
				</div>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-legend-0"
					type="button"
					onClick={() => setHovered(0)}
				>
					units
				</button>
				<button
					id="oracle-legend-2"
					type="button"
					onClick={() => setHovered(2)}
				>
					revenue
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
}
