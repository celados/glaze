'use client'
// Reference side of `scatter-default` (matches showcase/components/demos/scatter.tsx) with data update.
import {
	ChartTooltip,
	Grid,
	Scatter,
	ScatterChart,
	XAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { scatterRows, scatterRowsUpdated } from '../fixtures/scatter'

const ROWS = scatterRows()
const UPDATED = scatterRowsUpdated()

export default function ScatterDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<ScatterChart data={updated ? UPDATED : ROWS} aspectRatio="2/1">
					<Grid horizontal />
					<Scatter dataKey="sessions" />
					<Scatter dataKey="conversions" />
					<XAxis />
					<ChartTooltip />
				</ScatterChart>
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
