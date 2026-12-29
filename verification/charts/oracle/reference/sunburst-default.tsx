'use client'
// Reference side of the `sunburst-default` oracle case: the docs demo (components/demos/sunburst.tsx), through the migrated JSX API.
import {
	SunburstCenter,
	SunburstChart,
	SunburstHint,
	SunburstLabels,
	SunburstSegment,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { countSunburstArcs, sunburstData } from '../fixtures/sunburst'

const DATA = sunburstData()
const ARC_INDICES = Array.from({ length: countSunburstArcs(DATA) }, (_, i) => i)

export default function SunburstDefault() {
	const [focusId, setFocusId] = useState(DATA.name)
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
				<SunburstChart
					data={DATA}
					focusId={focusId}
					onFocusChange={setFocusId}
					size={440}
				>
					{ARC_INDICES.map((index) => (
						<SunburstSegment index={index} key={index} />
					))}
					<SunburstCenter />
					<SunburstLabels />
					<SunburstHint />
				</SunburstChart>
			</div>
		</div>
	)
}
