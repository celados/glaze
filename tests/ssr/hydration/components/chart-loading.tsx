import { createSignal } from 'solid-js'

import type { LoadingStyle } from '../../../../src/charts/kit'

import { AreaChartLoading } from '../../../../src/components/area-chart-loading'
import { BarChartLoading } from '../../../../src/components/bar-chart-loading'
import { LineChartLoading } from '../../../../src/components/line-chart-loading'

export const claim = '[data-testid="chart-loadings"] .ts-chart-host'

export function Fixture() {
	const [sweep, setSweep] = createSignal(false)
	const style = (): LoadingStyle => 'sweep'
	const ratio = () => '3 / 1'
	return (
		<section data-testid="chart-loadings" style={{ width: '480px' }}>
			<AreaChartLoading
				loadingStyle={sweep() ? style() : 'pulse'}
				gridShimmer={!sweep()}
				label="Loading area"
			/>
			<BarChartLoading aspectRatio={sweep() ? ratio() : '2 / 1'} />
			<LineChartLoading
				loadingStyle="sweep"
				gridShimmer={false}
				label="Loading line"
			/>
			<button type="button" onClick={() => setSweep(true)}>
				Switch loading sweep
			</button>
		</section>
	)
}
