'use client'
import type { HeatmapLevelStyles } from '@showcase/migrated-charts'

// Reference side of `heatmap-separators`: quarter separators with gradient + labels, pattern level fill, and gradient legend.
import {
	HEATMAP_DEFAULT_LEVEL_STYLES,
	HeatmapCells,
	HeatmapChart,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
	HeatmapSeparator,
	HeatmapTooltip,
	HeatmapXAxis,
	HeatmapYAxis,
} from '@showcase/migrated-charts'

import { heatmapData } from '../fixtures/heatmap'

const COLUMNS = heatmapData(52)
const LEVEL_STYLES: HeatmapLevelStyles = [
	HEATMAP_DEFAULT_LEVEL_STYLES[0],
	HEATMAP_DEFAULT_LEVEL_STYLES[1],
	{
		...HEATMAP_DEFAULT_LEVEL_STYLES[2],
		fillMode: 'pattern',
		pattern: 'diagonal',
	},
	HEATMAP_DEFAULT_LEVEL_STYLES[3],
	HEATMAP_DEFAULT_LEVEL_STYLES[4],
]

export default function HeatmapSeparators() {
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
							<HeatmapChart
								data={COLUMNS}
								layout="fluid"
								levelStyles={LEVEL_STYLES}
							>
								<HeatmapCells inactiveOpacity={1} inactiveScale={1} />
								<HeatmapXAxis />
								<HeatmapYAxis labelFormat="initial" tickFilter="all" />
								<HeatmapSeparator
									gradient={{
										from: 'var(--chart-label)',
										fromOpacity: 0,
										to: 'var(--chart-label)',
										toOpacity: 0,
										via: 'var(--chart-label)',
										viaOpacity: 0.45,
									}}
									groupBy="quarter"
									showLabels
									spacing={12}
								/>
								<HeatmapTooltip instant />
							</HeatmapChart>
							<HeatmapLegend
								inactiveOpacity={1}
								inactiveScale={1}
								levelStyles={LEVEL_STYLES}
								variant="gradient"
							/>
						</div>
					</HeatmapInteractionBoundary>
				</HeatmapInteractionProvider>
			</div>
		</div>
	)
}
