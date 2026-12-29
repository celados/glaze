'use client'
// Reference side of `heatmap-default`: the main heatmap demo (components/demos/heatmap.tsx).
import {
	HeatmapCells,
	HeatmapChart,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
	HeatmapTooltip,
	HeatmapXAxis,
	HeatmapYAxis,
} from '@showcase/migrated-charts'

import { heatmapData } from '../fixtures/heatmap'

const COLUMNS = heatmapData(52)

export default function HeatmapDefault() {
	return (
		<div className="oracle-box">
			<div
				style={{
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility',
				}}
			>
				<HeatmapInteractionProvider>
					<HeatmapInteractionBoundary>
						<div
							style={{
								display: 'flex',
								width: '100%',
								flexDirection: 'column',
								alignItems: 'stretch',
								gap: 12,
							}}
						>
							<HeatmapChart data={COLUMNS} layout="fluid">
								<HeatmapCells inactiveOpacity={1} inactiveScale={1} />
								<HeatmapXAxis />
								<HeatmapYAxis />
								<HeatmapTooltip instant />
							</HeatmapChart>
							<HeatmapLegend inactiveOpacity={1} inactiveScale={1} />
						</div>
					</HeatmapInteractionBoundary>
				</HeatmapInteractionProvider>
			</div>
		</div>
	)
}
