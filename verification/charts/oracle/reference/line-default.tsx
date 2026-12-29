'use client'
// Reference side of the `line-default` oracle case: the migrated chart through its JSX API.
import {
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	XAxis,
	YAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { areaRows, areaRowsUpdated } from '../fixtures/area'

const ROWS = areaRows()
const UPDATED = areaRowsUpdated()

export default function LineDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<LineChart data={updated ? UPDATED : ROWS} aspectRatio="2/1">
					<Grid horizontal />
					<Line dataKey="revenue" />
					<Line dataKey="costs" stroke="var(--chart-line-secondary)" />
					<XAxis />
					<YAxis />
					<ChartTooltip />
				</LineChart>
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
