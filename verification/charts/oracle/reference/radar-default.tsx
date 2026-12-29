'use client'
// Reference side of the `radar-default` oracle case: the radar of the docs demo (components/demos/radar.tsx, controlled hover), through the migrated JSX API.
// The wrapper also sets the font smoothing Glaze's reset gives every page (`antialiased`, `optimizeLegibility`): the radar's labels are SVG text, which the showcase page would otherwise render a shade heavier.
// The wrapper carries the oracle host attribute: a polar chart has no `data-bkm-kit` of its own. Its 4px left padding moves the chart 2px right: at 3px a label glyph pixel at the top spoke flickers
// between two captures of the page itself, and the oracle's settle compares captures byte for byte (see solid-translation.md).
import {
	RadarArea,
	RadarAxis,
	RadarChart,
	RadarGrid,
	RadarLabels,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { radarData, radarDataUpdated, radarMetrics } from '../fixtures/polar'

const METRICS = radarMetrics()
const ROWS = radarData()
const UPDATED = radarDataUpdated()

export default function RadarDefault() {
	const [updated, setUpdated] = useState(false)
	const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
	const data = updated ? UPDATED : ROWS
	return (
		<>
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
					<RadarChart
						data={data}
						hoveredIndex={hoveredIndex}
						metrics={METRICS}
						onHoverChange={setHoveredIndex}
						size={400}
					>
						<RadarGrid />
						<RadarAxis />
						<RadarLabels interactive />
						{data.map((item, index) => (
							<RadarArea index={index} key={item.label} />
						))}
					</RadarChart>
				</div>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-update"
					type="button"
					onClick={() => setUpdated((u) => !u)}
				>
					update
				</button>
			</div>
		</>
	)
}
