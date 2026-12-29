'use client'
// Reference side of `composed-default`: Area + SeriesBar + Line (matches showcase/components/demos/composed.tsx) with data update.
import {
	Area,
	ChartTooltip,
	ComposedChart,
	Grid,
	Line,
	SeriesBar,
	XAxis,
} from '@showcase/migrated-charts'
import { curveCatmullRom } from 'd3-shape'
import { useState } from 'react'

import { composedRows, composedRowsUpdated } from '../fixtures/composed'

const smoothCurve = curveCatmullRom.alpha(0.42)
const ROWS = composedRows()
const UPDATED = composedRowsUpdated()

export default function ComposedDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<ComposedChart
					aspectRatio="2 / 1"
					barGap={0}
					data={updated ? UPDATED : ROWS}
					maxBarSize={32}
					xDataKey="date"
				>
					<Grid horizontal />
					<Area
						curve={smoothCurve}
						dataKey="runRate"
						fill="var(--chart-4)"
						fillOpacity={0.32}
					/>
					<SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
					<Line
						curve={smoothCurve}
						dataKey="revenue"
						stroke="var(--chart-1)"
						strokeWidth={2.5}
					/>
					<ChartTooltip showCrosshair={false} />
					<XAxis numTicks={8} />
				</ComposedChart>
			</div>
			<div className="oracle-controls">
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
}
