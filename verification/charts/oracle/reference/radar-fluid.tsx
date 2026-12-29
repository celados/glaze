'use client'
// Reference side of the `radar-fluid` oracle case: a radar with no `size`, filling a 360px column (the demo passes a size; fluid width is the default), through the migrated JSX API.
// The wrapper carries the oracle host attribute and the font smoothing Glaze's reset gives every page (see radar-default); its 3px left padding keeps the chart off the pixel grid (see pie-default).
import {
	RadarArea,
	RadarAxis,
	RadarChart,
	RadarGrid,
	RadarLabels,
} from '@showcase/migrated-charts'

import { radarData, radarMetrics } from '../fixtures/polar'

const METRICS = radarMetrics()
const ROWS = radarData()

export default function RadarFluid() {
	return (
		<div className="oracle-box">
			<div
				data-bkm-kit=""
				style={{
					display: 'flex',
					justifyContent: 'center',
					width: '100%',
					paddingLeft: 4,
					boxSizing: 'border-box',
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility',
				}}
			>
				<div style={{ width: 360 }}>
					<RadarChart data={ROWS} metrics={METRICS}>
						<RadarGrid />
						<RadarAxis />
						<RadarLabels />
						{ROWS.map((item, index) => (
							<RadarArea index={index} key={item.label} />
						))}
					</RadarChart>
				</div>
			</div>
		</div>
	)
}
