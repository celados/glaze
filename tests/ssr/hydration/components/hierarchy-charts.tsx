import { createSignal } from 'solid-js'

import { ChoroplethChart } from '../../../../src/components/choropleth-chart'
import { HeatmapChart } from '../../../../src/components/heatmap-chart'
import { SankeyChart } from '../../../../src/components/sankey-chart'
import { SunburstChart } from '../../../../src/components/sunburst-chart'
import { WORLD_COUNTRIES } from '../../../../verification/charts/oracle/fixtures/choropleth'
import { heatmapData } from '../../../../verification/charts/oracle/fixtures/heatmap'
import { sankeyCompactData } from '../../../../verification/charts/oracle/fixtures/sankey'
import { sunburstCompactData } from '../../../../verification/charts/oracle/fixtures/sunburst'

export const claim = '[data-testid="hierarchy-charts"] > div'

const HEATMAP = heatmapData(8)
const SANKEY = sankeyCompactData()
const SUNBURST = sunburstCompactData()
const COUNTRIES = {
	...WORLD_COUNTRIES,
	features: WORLD_COUNTRIES.features.slice(0, 6),
}

export function Fixture() {
	const [alt, setAlt] = createSignal(false)
	const ratio = () => '16 / 9'
	const size = () => 300
	return (
		<section data-testid="hierarchy-charts" style={{ width: '480px' }}>
			<div>
				<HeatmapChart
					data={HEATMAP}
					cells={{ inactiveOpacity: alt() ? 0.5 : 1 }}
				/>
			</div>
			<div>
				<SankeyChart
					aspectRatio={alt() ? ratio() : '4 / 3'}
					data={SANKEY}
					link
					node
				/>
			</div>
			<div>
				<SunburstChart
					center
					data={SUNBURST}
					labels
					size={alt() ? size() : 260}
				/>
			</div>
			<div>
				<ChoroplethChart
					aspectRatio={alt() ? ratio() : '2 / 1'}
					data={COUNTRIES}
					feature={{ fill: 'var(--chart-scale-03)' }}
					zoomEnabled={alt()}
				/>
			</div>
			<button type="button" onClick={() => setAlt(true)}>
				Switch hierarchy look
			</button>
		</section>
	)
}
