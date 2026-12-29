'use client'
// Reference side of `scatter-styled`: custom ring/outline, yGradient, fadeOnHover off on one series, YAxis.
import {
	ChartTooltip,
	Grid,
	Scatter,
	ScatterChart,
	XAxis,
	YAxis,
} from '@showcase/migrated-charts'

import { scatterRows } from '../fixtures/scatter'

const ROWS = scatterRows()

export default function ScatterStyled() {
	return (
		<div className="oracle-box">
			<ScatterChart data={ROWS} aspectRatio="2/1">
				<Grid horizontal />
				<Scatter dataKey="sessions" radius={6} outlineWidth={1} yGradient />
				<Scatter
					dataKey="conversions"
					fill="var(--chart-2)"
					stroke="var(--chart-1)"
					fadeOnHover={false}
				/>
				<XAxis />
				<YAxis />
				<ChartTooltip />
			</ScatterChart>
		</div>
	)
}
