'use client'
// Reference side of `bar-loading`: status="loading" skeleton frozen at three offsets, then flipped to "ready" and back.
import {
	Bar,
	BarChart,
	BarXAxis,
	ChartTooltip,
	Grid,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { barRows } from '../fixtures/bar'

const ROWS = barRows()
const FRAMES = ['a', 'b', 'c'] as const

export default function BarLoadingRef() {
	const [loading, setLoading] = useState(true)
	const [frame, setFrame] = useState(0)
	return (
		<>
			<div
				className="oracle-box"
				data-freeze={loading ? FRAMES[frame] : undefined}
			>
				<BarChart
					data={ROWS}
					xDataKey="month"
					aspectRatio="2/1"
					status={loading ? 'loading' : 'ready'}
				>
					<Grid horizontal />
					<Bar
						dataKey="revenue"
						fill="var(--chart-line-primary)"
						lineCap="round"
					/>
					<Bar
						dataKey="profit"
						fill="var(--chart-line-secondary)"
						lineCap="round"
					/>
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
				<button
					id="oracle-toggle"
					type="button"
					onClick={() => setLoading((l) => !l)}
				>
					toggle
				</button>
			</div>
		</>
	)
}
