'use client'
// Reference side of the `sankey-default` oracle case: the docs demo (components/demos/sankey.tsx), through the migrated JSX API.
import {
	SankeyChart,
	SankeyLink,
	SankeyNode,
	SankeyTooltip,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { sankeyData, sankeyDataUpdated } from '../fixtures/sankey'

const BASE = sankeyData()
const UPDATED = sankeyDataUpdated()

export default function SankeyDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div
				className="oracle-box"
				style={{
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility',
				}}
			>
				<SankeyChart
					aspectRatio="16 / 9"
					data={updated ? UPDATED : BASE}
					nodePadding={24}
					nodeWidth={16}
				>
					<SankeyLink />
					<SankeyNode labelOrientation="vertical" lineCap={4} />
					<SankeyTooltip />
				</SankeyChart>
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
