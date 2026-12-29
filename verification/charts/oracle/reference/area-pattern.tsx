'use client'
// Reference side of the `area-pattern` oracle case: the pattern-area demo, through the migrated JSX API.
import {
	Area,
	AreaChart,
	ChartTooltip,
	Grid,
	PatternArea,
	XAxis,
} from '@showcase/migrated-charts'

import { areaRows } from '../fixtures/area'

const ROWS = areaRows()

export default function AreaPattern() {
	return (
		<div className="oracle-box">
			<AreaChart data={ROWS} aspectRatio="2/1">
				<Grid horizontal />
				<PatternArea
					dataKey="revenue"
					patternPreset="diagonal"
					patternColor="var(--chart-1)"
				/>
				<Area dataKey="revenue" fillOpacity={0} strokeWidth={2.5} />
				<XAxis />
				<ChartTooltip />
			</AreaChart>
		</div>
	)
}
