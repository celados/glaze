'use client'
// Reference side of `heatmap-dimming`: default cell & legend hover dimming, non-instant tooltip and 2-D keyboard navigation.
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

const COLUMNS = heatmapData(26)

export default function HeatmapDimming() {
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
								<HeatmapCells activeScale={1.15} inactiveOpacity={0.3} />
								<HeatmapXAxis />
								<HeatmapYAxis />
								<HeatmapTooltip />
							</HeatmapChart>
							<HeatmapLegend inactiveOpacity={0.3} />
						</div>
					</HeatmapInteractionBoundary>
				</HeatmapInteractionProvider>
			</div>
		</div>
	)
}
