import { createSignal } from 'solid-js'

import { CandlestickChart } from '../../../../src/components/candlestick-chart'
import { LiveLineChart } from '../../../../src/components/live-line-chart'
import { ScatterChart } from '../../../../src/components/scatter-chart'
import {
	SparklineChart,
	type SparklineKind,
} from '../../../../src/components/sparkline-chart'
import { candlestickRows } from '../../../../verification/charts/oracle/fixtures/candlestick'
import {
	LIVE_WINDOW_SECS,
	liveLineSeed,
} from '../../../../verification/charts/oracle/fixtures/live-line'
import { scatterRows } from '../../../../verification/charts/oracle/fixtures/scatter'
import { sparklineRevenue } from '../../../../verification/charts/oracle/fixtures/sparkline'

export const claim = '[data-testid="cartesian-charts"] > div'

const CANDLES = candlestickRows()
const SCATTER = scatterRows()
const LIVE = liveLineSeed()

export function Fixture() {
	const [alt, setAlt] = createSignal(false)
	const ratio = () => '3 / 1'
	const sparkKind = (): SparklineKind => 'line'
	return (
		<section data-testid="cartesian-charts" style={{ width: '480px' }}>
			<div>
				<CandlestickChart
					data={CANDLES}
					aspectRatio={alt() ? ratio() : '2 / 1'}
					grid={{ horizontal: !alt() }}
					candlestick={{ fadedOpacity: 0.25 }}
					xAxis
				/>
			</div>
			<div>
				<ScatterChart
					data={SCATTER}
					aspectRatio={alt() ? ratio() : '2 / 1'}
					grid={{ horizontal: true }}
					series={[{ dataKey: 'sessions' }, { dataKey: 'conversions' }]}
					xAxis
				/>
			</div>
			<div>
				<LiveLineChart
					data={LIVE}
					value={LIVE[LIVE.length - 1]?.value ?? 0}
					window={LIVE_WINDOW_SECS}
					style={{ height: '160px' }}
					line={{ dataKey: 'value' }}
				/>
			</div>
			<div>
				<SparklineChart
					ariaLabel="Revenue sparkline"
					kind={alt() ? sparkKind() : 'area'}
					data={sparklineRevenue}
					color="var(--chart-1)"
				/>
			</div>
			<button type="button" onClick={() => setAlt(true)}>
				Switch cartesian look
			</button>
		</section>
	)
}
