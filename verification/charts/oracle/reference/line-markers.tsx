'use client'
// Reference side of the `line-markers` oracle case: the line demo's event markers (lineChartDocsMarkers), through the migrated JSX API.
import {
	ChartMarkers,
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	XAxis,
} from '@showcase/migrated-charts'

import { docsMarkers, lineRows } from '../fixtures/line'

const ROWS = lineRows()
const MARKERS = docsMarkers()

export default function LineMarkers() {
	return (
		<div className="oracle-box">
			<LineChart data={ROWS} aspectRatio="2/1">
				<Grid horizontal />
				<Line dataKey="users" stroke="var(--chart-line-primary)" />
				<Line dataKey="pageviews" stroke="var(--chart-line-secondary)" />
				<XAxis />
				<ChartTooltip />
				<ChartMarkers items={MARKERS} />
			</LineChart>
		</div>
	)
}
