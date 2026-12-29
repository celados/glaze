'use client'
// Reference side of `bar-stacked`: stacked vertical bars with stackGap and y-axis.
import {
	Bar,
	BarChart,
	BarXAxis,
	BarYAxis,
	ChartTooltip,
	Grid,
} from '@showcase/migrated-charts'

import { barRows } from '../fixtures/bar'

const ROWS = barRows()

export default function BarStacked() {
	return (
		<div className="oracle-box">
			<BarChart
				data={ROWS}
				xDataKey="month"
				aspectRatio="2/1"
				stacked
				stackGap={2}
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
				<BarYAxis />
				<ChartTooltip />
			</BarChart>
		</div>
	)
}
