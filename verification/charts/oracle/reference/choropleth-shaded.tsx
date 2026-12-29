'use client'
// Reference side of the `choropleth-shaded` oracle case: value-shaded map with graticule and value tooltip (lib/chart-docs/choropleth.ts).
import {
	ChoroplethChart,
	ChoroplethFeatureComponent,
	ChoroplethGraticule,
	ChoroplethTooltip,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import {
	CHOROPLETH_VALUES,
	CHOROPLETH_VALUES_UPDATED,
	WORLD_COUNTRIES,
} from '../fixtures/choropleth'

export default function ChoroplethShaded() {
	const [updated, setUpdated] = useState(false)
	const values = updated ? CHOROPLETH_VALUES_UPDATED : CHOROPLETH_VALUES
	return (
		<>
			<div
				className="oracle-box"
				style={{
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility',
				}}
			>
				<ChoroplethChart aspectRatio="16 / 9" data={WORLD_COUNTRIES}>
					<ChoroplethGraticule />
					<ChoroplethFeatureComponent
						getFeatureColor={(feat) => {
							const v = values[feat.properties?.name ?? ''] ?? 0
							if (v >= 200) return 'var(--chart-scale-05)'
							if (v >= 140) return 'var(--chart-scale-04)'
							if (v >= 80) return 'var(--chart-scale-03)'
							return 'var(--chart-scale-02)'
						}}
					/>
					<ChoroplethTooltip
						getFeatureValue={(feat) => values[feat.properties?.name ?? '']}
						valueLabel="Users"
					/>
				</ChoroplethChart>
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
