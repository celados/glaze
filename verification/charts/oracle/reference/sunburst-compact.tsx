'use client'
// Reference side of the `sunburst-compact` oracle case: minimal usage without labels or hint (lib/chart-docs/sunburst.ts).
import {
	SunburstCenter,
	SunburstChart,
	SunburstSegment,
} from '@showcase/migrated-charts'

import { countSunburstArcs, sunburstCompactData } from '../fixtures/sunburst'

const DATA = sunburstCompactData()
const ARC_INDICES = Array.from({ length: countSunburstArcs(DATA) }, (_, i) => i)

export default function SunburstCompact() {
	return (
		<div className="oracle-box">
			<div
				data-bkm-kit=""
				style={{
					display: 'flex',
					justifyContent: 'center',
					width: '100%',
					paddingLeft: 3,
					boxSizing: 'border-box',
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility',
				}}
			>
				<SunburstChart data={DATA} size={360}>
					{ARC_INDICES.map((index) => (
						<SunburstSegment index={index} key={index} />
					))}
					<SunburstCenter />
				</SunburstChart>
			</div>
		</div>
	)
}
