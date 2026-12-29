'use client'
// Reference side of the `area-loading-component-sweep` oracle case: the area demo's `component` loading mode (sweep), frozen at fixed animation offsets.
import { AreaChartLoading } from '@showcase/migrated-charts'
import { useState } from 'react'

const NEXT = { a: 'b', b: 'c', c: 'a' } as const

export default function AreaLoadingComponentSweep() {
	const [freeze, setFreeze] = useState<'a' | 'b' | 'c'>('a')
	return (
		<>
			<div className="oracle-box" data-freeze={freeze}>
				<AreaChartLoading aspectRatio="2/1" loadingStyle="sweep" />
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-freeze"
					type="button"
					onClick={() => setFreeze((f) => NEXT[f])}
				>
					freeze
				</button>
			</div>
		</>
	)
}
