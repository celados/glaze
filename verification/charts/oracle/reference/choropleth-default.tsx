'use client'
// Reference side of the `choropleth-default` oracle case: the docs demo (components/demos/choropleth.tsx), through the migrated JSX API.
import {
	ChoroplethChart,
	ChoroplethFeatureComponent,
	ChoroplethTooltip,
} from '@showcase/migrated-charts'

import { WORLD_COUNTRIES } from '../fixtures/choropleth'

export default function ChoroplethDefault() {
	return (
		<div
			className="oracle-box"
			style={{
				WebkitFontSmoothing: 'antialiased',
				textRendering: 'optimizeLegibility',
			}}
		>
			<ChoroplethChart aspectRatio="16 / 9" data={WORLD_COUNTRIES} zoomEnabled>
				<ChoroplethFeatureComponent fill="var(--chart-scale-03)" />
				<ChoroplethTooltip />
			</ChoroplethChart>
		</div>
	)
}
