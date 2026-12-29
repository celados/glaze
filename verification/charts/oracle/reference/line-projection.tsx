'use client'
// Reference side of the `line-projection` oracle case: the projection demo (a target path and an auto path from the last segment), through the migrated JSX API.
import {
	buildProjectionPath,
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	LineSeriesTerminalMarker,
	ProjectionLine,
	XAxis,
} from '@showcase/migrated-charts'

import { lineRows } from '../fixtures/line'

const ROWS = lineRows()
const TARGET = buildProjectionPath({
	sourceData: ROWS as unknown as Record<string, unknown>[],
	seriesKey: 'users',
	mode: 'target',
	pathDensity: 'endpoints',
	horizonPoints: 6,
	endValue: 301,
})
const AUTO = buildProjectionPath({
	sourceData: ROWS as unknown as Record<string, unknown>[],
	seriesKey: 'users',
	mode: 'auto',
	autoMethod: 'lastSegment',
	pathDensity: 'endpoints',
	horizonPoints: 6,
})

export default function LineProjection() {
	return (
		<div className="oracle-box">
			<LineChart data={ROWS} aspectRatio="2/1">
				<Grid horizontal />
				<Line dataKey="users" stroke="var(--chart-line-primary)" />
				<LineSeriesTerminalMarker
					dataKey="users"
					ringGap={6}
					stroke="var(--chart-1)"
				/>
				<ProjectionLine
					curveKind="bezier"
					data={TARGET}
					gradientEnd="var(--chart-5)"
					gradientStart="var(--chart-3)"
					showEndMarker
					stroke="var(--chart-3)"
					strokeDasharray="1,4"
					strokeStyle="gradient"
					strokeWidth={2}
				/>
				<ProjectionLine
					curveKind="bezier"
					data={AUTO}
					gradientEnd="var(--chart-5)"
					gradientStart="var(--chart-3)"
					showEndMarker
					stroke="var(--chart-3)"
					strokeDasharray="1,4"
					strokeStyle="gradient"
					strokeWidth={2}
				/>
				<XAxis />
				<ChartTooltip />
			</LineChart>
		</div>
	)
}
