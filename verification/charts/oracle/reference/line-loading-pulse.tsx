'use client'
// Reference side of the `line-loading-pulse` oracle case: the line demo's `status` loading mode (pulse), frozen at
// fixed animation offsets, then flipped to ready.
import {
	ChartMarkers,
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	XAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { areaRows } from '../fixtures/area'
import { docsMarkers } from '../fixtures/line'

const ROWS = areaRows()
const MARKERS = docsMarkers()
const NEXT = { a: 'b', b: 'c', c: 'a' } as const

// Back to loading, the pulse and the sweep start at the flip and never settle: freeze the moment the host shows the loading look.
const freezeWhenLoading = (freeze: () => void): void => {
	const tick = (): void => {
		if (document.querySelector('[data-bkm-status="loading"]')) freeze()
		else requestAnimationFrame(tick)
	}
	requestAnimationFrame(tick)
}

export default function LineLoadingPulse() {
	const [loading, setLoading] = useState(true)
	const [freeze, setFreeze] = useState<'a' | 'b' | 'c' | undefined>('a')
	return (
		<>
			<div className="oracle-box" data-freeze={freeze}>
				<LineChart
					data={ROWS}
					aspectRatio="2/1"
					status={loading ? 'loading' : 'ready'}
				>
					<Grid horizontal />
					<Line
						dataKey="revenue"
						stroke="var(--chart-line-primary)"
						loadingStyle="pulse"
					/>
					<Line
						dataKey="costs"
						stroke="var(--chart-line-secondary)"
						loadingStyle="pulse"
					/>
					<XAxis />
					<ChartTooltip />
					<ChartMarkers items={MARKERS} />
				</LineChart>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-freeze"
					type="button"
					onClick={() => setFreeze((f) => (f ? NEXT[f] : 'a'))}
				>
					freeze
				</button>
				<button
					id="oracle-toggle"
					type="button"
					onClick={() => {
						setFreeze(undefined)
						setLoading(!loading)
						if (!loading) freezeWhenLoading(() => setFreeze('a'))
					}}
				>
					toggle
				</button>
			</div>
		</>
	)
}
