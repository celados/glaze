'use client'
// Reference side of `bar-horizontal`: horizontal grouped bars.
import {
	Bar,
	BarChart,
	BarYAxis,
	ChartTooltip,
	Grid,
} from '@showcase/migrated-charts'

import { barRows } from '../fixtures/bar'

const ROWS = barRows()

export default function BarHorizontal() {
	return (
		<div className="oracle-box">
			<BarChart
				data={ROWS}
				xDataKey="month"
				aspectRatio="2/1"
				orientation="horizontal"
			>
				<Grid vertical />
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
				<BarYAxis />
				<ChartTooltip />
			</BarChart>
		</div>
	)
}
