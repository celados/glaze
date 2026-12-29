'use client'
// Reference side of `bar-squares`: stacked-square bars with column track and ChartLegend.
import {
	BarChart,
	BarColumnTrack,
	BarSquares,
	BarXAxis,
	ChartLegend,
	ChartLegendHoverProvider,
	ChartTooltip,
	Grid,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { barRows } from '../fixtures/bar'

const ROWS = barRows()
const LEGEND_ITEMS = [
	{ label: 'Revenue (gradient)', value: 100, color: 'var(--chart-1)' },
	{ label: 'Profit (pattern)', value: 100, color: 'var(--chart-2)' },
]

export default function BarSquaresRef() {
	const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
	return (
		<>
			<div className="oracle-box">
				<div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
					<ChartLegendHoverProvider
						hoveredIndex={hoveredIndex}
						onHoverChange={setHoveredIndex}
					>
						<div style={{ flex: 1, minWidth: 0 }}>
							<BarChart data={ROWS} xDataKey="month" aspectRatio="2/1">
								<Grid horizontal />
								<BarColumnTrack fill="var(--bkm-muted)" opacity={0.15} />
								<BarSquares
									dataKey="revenue"
									fill="var(--chart-1)"
									useGradient
									gradientStops={[
										{ offset: 0, color: 'var(--chart-1)' },
										{ offset: 100, color: 'var(--chart-2)' },
									]}
								/>
								<BarSquares
									dataKey="profit"
									fill="var(--chart-2)"
									patternPreset="diagonal"
								/>
								<BarXAxis />
								<ChartTooltip />
							</BarChart>
						</div>
					</ChartLegendHoverProvider>
					<div style={{ width: 200 }}>
						<ChartLegend
							hoveredIndex={hoveredIndex}
							items={LEGEND_ITEMS}
							onHover={setHoveredIndex}
							title="Series"
						/>
					</div>
				</div>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-legend-0"
					type="button"
					onClick={() => setHoveredIndex(0)}
				>
					revenue
				</button>
				<button
					id="oracle-legend-1"
					type="button"
					onClick={() => setHoveredIndex(1)}
				>
					profit
				</button>
				<button
					id="oracle-legend-none"
					type="button"
					onClick={() => setHoveredIndex(null)}
				>
					none
				</button>
			</div>
		</>
	)
}
