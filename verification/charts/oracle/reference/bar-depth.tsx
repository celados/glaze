'use client'
// Reference side of `bar-depth`: 3D depth bars (pulse paused for deterministic hover/trace).
import {
	Bar,
	BarChart,
	BarDepthBack,
	BarDepthFront,
	BarDepthProvider,
	BarPulse,
	BarXAxis,
	ChartTooltip,
	Grid,
} from '@showcase/migrated-charts'

import { barRows } from '../fixtures/bar'

const ROWS = barRows()

export default function BarDepth() {
	return (
		<div className="oracle-box">
			<BarChart data={ROWS} xDataKey="month" aspectRatio="2/1">
				<Grid horizontal />
				<BarDepthProvider groundShadow={0.26}>
					<BarDepthBack dataKey="revenue" color="var(--chart-1)" />
					<Bar dataKey="revenue" fill="var(--chart-1)" />
					<BarDepthFront dataKey="revenue" />
					<BarPulse
						dataKey="revenue"
						activeIndex={ROWS.length - 1}
						pulsePaused
					/>
				</BarDepthProvider>
				<BarXAxis />
				<ChartTooltip />
			</BarChart>
		</div>
	)
}
