'use client'
// Reference side of the `line-segment` oracle case: the segment demo's chart (a drag selects a range), with a button that drags across it.
import {
	ChartTooltip,
	Grid,
	Line,
	LineChart,
	SegmentBackground,
	SegmentLineFrom,
	SegmentLineTo,
	XAxis,
} from '@showcase/migrated-charts'

import { lineRows } from '../fixtures/line'
import { syntheticDrag } from '../fixtures/synthetic-drag'

const ROWS = lineRows()

export default function LineSegment() {
	return (
		<>
			<div className="oracle-box">
				<LineChart data={ROWS} aspectRatio="2/1">
					<Grid horizontal />
					<Line dataKey="users" stroke="var(--chart-line-primary)" />
					<XAxis />
					<ChartTooltip />
					<SegmentBackground />
					<SegmentLineFrom />
					<SegmentLineTo />
				</LineChart>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-drag"
					type="button"
					onClick={() => syntheticDrag(0, [0.3, 0.5], [0.7, 0.5])}
				>
					drag
				</button>
			</div>
		</>
	)
}
