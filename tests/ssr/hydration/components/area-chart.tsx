import { AreaChart } from '../../../../src/components/area-chart'
import { BarChart } from '../../../../src/components/bar-chart'
import { ComposedChart } from '../../../../src/components/composed-chart'
import { LineChart } from '../../../../src/components/line-chart'
import {
	barGuideOptions,
	barGuideRows,
	composedGuideOptions,
	composedGuideRows,
	guideOptions,
	guideRows,
} from '../../../../verification/charts/oracle/fixtures/guides'

/** AreaChart beside the other cartesian shells (line, bar, composed): the chart hosts, the guide paint and range table, and the loading label: every node the
 * cartesian shells render on both sides. */
export const claim = '.ts-chart-host, .gc-guide-range-table, output'

const rows = guideRows.map(({ date, value }) => ({ date, value }))

export function Fixture() {
	return (
		<div style={{ width: '480px' }}>
			<LineChart
				{...guideOptions}
				data={guideRows}
				lines={[{ dataKey: 'value' }]}
				ariaLabel="Guided line"
			/>
			<AreaChart
				data={rows}
				background={{ pattern: 'dots', color: 'var(--chart-grid)' }}
				referenceAreas={[{ y1: 30, y2: 40, pattern: 'diagonal' }]}
				areas={[{ dataKey: 'value' }]}
				ariaLabel="Patterned area"
			/>
			<AreaChart
				data={rows}
				status="loading"
				loadingLabel="Loading revenue"
				areas={[{ dataKey: 'value' }]}
				ariaLabel="Loading area"
			/>
			<BarChart
				{...barGuideOptions}
				data={barGuideRows}
				xDataKey="day"
				bars={[{ dataKey: 'value' }]}
				ariaLabel="Guided bars"
			/>
			<ComposedChart
				{...composedGuideOptions}
				data={composedGuideRows}
				lines={[{ dataKey: 'value' }]}
				bars={[{ dataKey: 'bar' }]}
				ariaLabel="Guided composed"
			/>
		</div>
	)
}
