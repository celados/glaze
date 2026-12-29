'use client'
// Reference side of `bar-default`: grouped vertical bars with update button.
import {
	Bar,
	BarChart,
	BarXAxis,
	ChartTooltip,
	Grid,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { barRows, barRowsUpdated } from '../fixtures/bar'

const ROWS = barRows()
const UPDATED = barRowsUpdated()

export default function BarDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<BarChart
					data={updated ? UPDATED : ROWS}
					xDataKey="month"
					aspectRatio="2/1"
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
