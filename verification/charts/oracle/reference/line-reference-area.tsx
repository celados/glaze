'use client'
// Reference side of the `line-reference-area` oracle case: the reference-area demo, through the migrated JSX API.
import {
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	ReferenceArea,
	XAxis,
} from '@showcase/migrated-charts'

import { lineRows } from '../fixtures/line'

const ROWS = lineRows()

export default function LineReferenceArea() {
	return (
		<div className="oracle-box">
			<LineChart data={ROWS} aspectRatio="2/1">
				<Grid horizontal />
				<ReferenceArea y1={1200} y2={1800} showMarkers strokeStyle="dashed" />
				<Line dataKey="users" stroke="var(--chart-line-primary)" />
				<XAxis />
				<ChartTooltip />
			</LineChart>
		</div>
	)
}
