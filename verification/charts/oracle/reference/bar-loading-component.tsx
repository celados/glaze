'use client'
// Reference side of `bar-loading-component`: standalone `<BarChartLoading aspectRatio="2/1" />`.
import { BarChartLoading } from '@showcase/migrated-charts'
import { useState } from 'react'

const FRAMES = ['a', 'b', 'c'] as const

export default function BarLoadingComponentRef() {
	const [frame, setFrame] = useState(0)
	return (
		<>
			<div className="oracle-box" data-freeze={FRAMES[frame]}>
				<BarChartLoading aspectRatio="2/1" />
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
