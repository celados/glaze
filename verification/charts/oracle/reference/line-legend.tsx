'use client'
// Reference side of the `line-legend` oracle case: the markers demo's chart beside its ChartLegend, sharing a hovered series index; buttons set the hover as a legend row's pointer would.
import {
	ChartLegend,
	ChartLegendHoverProvider,
	ChartMarkers,
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	XAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { demoMarkers, lineRows } from '../fixtures/line'

const ROWS = lineRows()
const MARKERS = demoMarkers()
const ITEMS = [
	{ label: 'Users', value: 100, color: 'var(--chart-line-primary)' },
	{ label: 'Pageviews', value: 100, color: 'var(--chart-line-secondary)' },
]

export default function LineLegend() {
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
							<LineChart data={ROWS} aspectRatio="2/1">
								<Grid horizontal />
								<Line
									dataKey="users"
									stroke="var(--chart-line-primary)"
									showMarkers
									markers={{ radius: 5, fill: 'var(--chart-line-primary)' }}
									dashFromIndex={22}
									dashArray="6,4"
								/>
								<Line
									dataKey="pageviews"
									stroke="var(--chart-line-secondary)"
								/>
								<XAxis />
								<ChartTooltip />
								<ChartMarkers items={MARKERS} />
							</LineChart>
						</ChartLegendHoverProvider>
					</div>
					<div style={{ width: 200 }}>
						<ChartLegend
							hoveredIndex={hovered}
							items={ITEMS}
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
}
