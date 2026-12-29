'use client'
// Reference side of the `line-series-markers` oracle case: the markers demo (point markers, a dashed tail, a three-marker cluster), through the migrated JSX API.
import {
	ChartMarkers,
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	XAxis,
} from '@showcase/migrated-charts'

import { demoMarkers, lineRows } from '../fixtures/line'

const ROWS = lineRows()
const MARKERS = demoMarkers()

export default function LineSeriesMarkers() {
	return (
		<div className="oracle-box">
			<LineChart data={ROWS} aspectRatio="2/1">
				<Grid horizontal />
				<Line
					dataKey="users"
					stroke="var(--chart-line-primary)"
					showMarkers
					markers={{ radius: 5, fill: 'var(--chart-line-primary)' }}
					dashFromIndex={22}
					dashArray="6,4"
				/>
				<Line dataKey="pageviews" stroke="var(--chart-line-secondary)" />
				<XAxis />
				<ChartTooltip />
				<ChartMarkers items={MARKERS} />
			</LineChart>
		</div>
	)
}
