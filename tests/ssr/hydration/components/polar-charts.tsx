import { createSignal } from 'solid-js'

import { FunnelChart } from '../../../../src/components/funnel-chart'
import {
	GaugeChart,
	type GaugeOrientation,
} from '../../../../src/components/gauge-chart'
import { PieChart } from '../../../../src/components/pie-chart'
import { RadarChart } from '../../../../src/components/radar-chart'
import { RingChart } from '../../../../src/components/ring-chart'
import { funnelData } from '../../../../verification/charts/oracle/fixtures/funnel'
import {
	gaugeDocs,
	pieData,
	radarData,
	radarMetrics,
	ringData,
} from '../../../../verification/charts/oracle/fixtures/polar'

export const claim = '[data-testid="polar-charts"] > div'

const PIE = pieData()
const RADAR = radarData()
const METRICS = radarMetrics()
const RING = ringData()
const FUNNEL = funnelData()

export function Fixture() {
	const [alt, setAlt] = createSignal(false)
	const orientation = (): GaugeOrientation => 'linear'
	const size = () => 260
	return (
		<section data-testid="polar-charts" style={{ width: '400px' }}>
			<button type="button" onClick={() => setAlt(true)}>
				Switch polar look
			</button>
			<div>
				<PieChart
					data={PIE}
					size={alt() ? size() : 240}
					innerRadius={alt() ? 60 : 0}
					center={alt() ? { defaultLabel: 'Total' } : undefined}
				/>
			</div>
			<div>
				<RadarChart
					data={RADAR}
					metrics={METRICS}
					size={alt() ? size() : 240}
					grid
					axis
					labels
					areas={RADAR.map((_, index) => ({ index }))}
				/>
			</div>
			<div>
				<RingChart
					data={RING}
					size={alt() ? size() : 240}
					center={{ defaultLabel: 'Sessions' }}
				/>
			</div>
			<div style={{ height: '240px' }}>
				<GaugeChart
					value={alt() ? 45 : gaugeDocs.value}
					centerValue={gaugeDocs.centerValue}
					defaultLabel={gaugeDocs.defaultLabel}
					orientation={alt() ? orientation() : 'arc'}
				/>
			</div>
			<div>
				<FunnelChart
					color="var(--chart-1)"
					data={FUNNEL}
					layers={alt() ? 2 : 3}
					edges={alt() ? 'straight' : 'curved'}
				/>
			</div>
		</section>
	)
}
