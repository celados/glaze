'use client'
// Reference side of the `area-background` oracle case: an area chart over a patterned background, through the migrated JSX API.
import {
	Area,
	AreaChart,
	Background,
	ChartTooltip,
	Grid,
	XAxis,
} from '@showcase/migrated-charts'

import { areaRows } from '../fixtures/area'

const ROWS = areaRows()

export default function AreaBackground() {
	return (
		<div className="oracle-box">
			<AreaChart data={ROWS} aspectRatio="2/1">
				<Background pattern="dots" color="var(--chart-grid)" />
				<Grid horizontal />
				<Area
					dataKey="revenue"
					fill="var(--chart-line-primary)"
					fillOpacity={0.3}
					fadeEdges
				/>
				<XAxis />
				<ChartTooltip />
			</AreaChart>
		</div>
	)
}
