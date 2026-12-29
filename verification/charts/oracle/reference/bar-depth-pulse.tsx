'use client'
// Reference side of `bar-depth-pulse`: 3D depth bars with active pulse wave, frozen at fixed animation offsets.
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
import { useState } from 'react'

import { barRows } from '../fixtures/bar'

const ROWS = barRows()
const FRAMES = ['a', 'b', 'c'] as const

export default function BarDepthPulse() {
	const [frame, setFrame] = useState(0)
	return (
		<>
			<div className="oracle-box" data-freeze={FRAMES[frame]}>
				<BarChart data={ROWS} xDataKey="month" aspectRatio="2/1">
					<Grid horizontal />
					<BarDepthProvider groundShadow={0.26}>
						<BarDepthBack dataKey="revenue" color="var(--chart-1)" />
						<Bar dataKey="revenue" fill="var(--chart-1)" />
						<BarDepthFront dataKey="revenue" />
						<BarPulse
							dataKey="revenue"
							activeIndex={ROWS.length - 1}
							pulsePaused={false}
						/>
					</BarDepthProvider>
					<BarXAxis />
					<ChartTooltip />
				</BarChart>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-freeze"
					type="button"
					onClick={() => setFrame((f) => (f + 1) % FRAMES.length)}
				>
					freeze
				</button>
			</div>
		</>
	)
}
