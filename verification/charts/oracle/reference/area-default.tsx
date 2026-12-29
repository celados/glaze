'use client'
// Reference side of the `area-default` oracle case: the migrated chart through its JSX API.
import {
	Area,
	AreaChart,
	ChartTooltip,
	Grid,
	XAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { areaRows, areaRowsUpdated } from '../fixtures/area'

const ROWS = areaRows()
const UPDATED = areaRowsUpdated()

export default function AreaDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<AreaChart data={updated ? UPDATED : ROWS} aspectRatio="2/1">
					<Grid horizontal />
					<Area
						dataKey="revenue"
						fill="var(--chart-line-primary)"
						fillOpacity={0.3}
						fadeEdges
					/>
					<Area
						dataKey="costs"
						fill="var(--chart-line-secondary)"
						fillOpacity={0.3}
						fadeEdges
					/>
					<XAxis />
					<ChartTooltip />
				</AreaChart>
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
