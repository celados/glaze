'use client'
// Reference side of the `area-loading-pulse` oracle case: the area demo's `status` loading mode (pulse), frozen at
// fixed animation offsets, then flipped to ready.
import {
	Area,
	AreaChart,
	ChartTooltip,
	Grid,
	XAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { areaRows } from '../fixtures/area'

const ROWS = areaRows()
const NEXT = { a: 'b', b: 'c', c: 'a' } as const

// Back to loading, the pulse and the sweep start at the flip and never settle: freeze the moment the host shows the loading look.
const freezeWhenLoading = (freeze: () => void): void => {
	const tick = (): void => {
		if (document.querySelector('[data-bkm-status="loading"]')) freeze()
		else requestAnimationFrame(tick)
	}
	requestAnimationFrame(tick)
}

export default function AreaLoadingPulse() {
	const [loading, setLoading] = useState(true)
	const [freeze, setFreeze] = useState<'a' | 'b' | 'c' | undefined>('a')
	return (
		<>
			<div className="oracle-box" data-freeze={freeze}>
				<AreaChart
					data={ROWS}
					aspectRatio="2/1"
					status={loading ? 'loading' : 'ready'}
				>
					<Grid horizontal />
					<Area
						dataKey="revenue"
						fill="var(--chart-line-primary)"
						fillOpacity={0.3}
						fadeEdges
						loadingStyle="pulse"
					/>
					<Area
						dataKey="costs"
						fill="var(--chart-line-secondary)"
						fillOpacity={0.3}
						fadeEdges
						loadingStyle="pulse"
					/>
					<XAxis />
					<ChartTooltip />
				</AreaChart>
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
