'use client'
// Reference side of `heatmap-loading`: loading status transitioning to ready (docs example 1: status="loading" -> "ready").
import {
	HeatmapCells,
	HeatmapChart,
	HeatmapTooltip,
	HeatmapXAxis,
	HeatmapYAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { heatmapData } from '../fixtures/heatmap'

const COLUMNS = heatmapData(52)

export default function HeatmapLoading() {
	const [ready, setReady] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<div
					style={{
						WebkitFontSmoothing: 'antialiased',
						textRendering: 'optimizeLegibility',
					}}
				>
					<HeatmapChart
						animate={ready}
						data={COLUMNS}
						layout="fluid"
						status={ready ? 'ready' : 'loading'}
					>
						<HeatmapCells inactiveOpacity={1} inactiveScale={1} />
						<HeatmapXAxis />
						<HeatmapYAxis />
						<HeatmapTooltip instant />
					</HeatmapChart>
				</div>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-update"
					type="button"
					onClick={() => setReady((r) => !r)}
				>
					ready
				</button>
			</div>
		</>
	)
}
