import { createSignal } from 'solid-js'

import { ChartBrushLayout } from '../../../../src/components/chart-brush-layout'
import {
	ChartLegend,
	type LegendItem,
} from '../../../../src/components/chart-legend'
import { LineChart } from '../../../../src/components/line-chart'
import { ProfitLossLine } from '../../../../src/components/profit-loss-line'
import { lineRows } from '../../../../verification/charts/oracle/fixtures/line'

export const claim =
	'[data-testid="chart-aux"] .bk-brush, [data-testid="chart-aux"] .bk-legend, [data-testid="chart-aux"] .ts-chart-host'

const ROWS = lineRows()
const PNL_ROWS = [
	{ date: new Date('2026-01-01T00:00:00Z'), delta: -12 },
	{ date: new Date('2026-01-02T00:00:00Z'), delta: 8 },
	{ date: new Date('2026-01-03T00:00:00Z'), delta: 24 },
	{ date: new Date('2026-01-04T00:00:00Z'), delta: -5 },
	{ date: new Date('2026-01-05T00:00:00Z'), delta: 19 },
]
const LEGEND_ITEMS: readonly LegendItem[] = [
	{ label: 'Revenue', value: 740, maxValue: 1000, color: 'var(--chart-1)' },
	{ label: 'Costs', value: 420, maxValue: 1000, color: 'var(--chart-2)' },
]

export function Fixture() {
	const [fit, setFit] = createSignal(false)
	const [hovered, setHovered] = createSignal<number | null>(null)
	const heading = () => 'Breakdown'
	const ratio = () => '3 / 1'
	return (
		<section data-testid="chart-aux" style={{ width: '480px' }}>
			<ChartBrushLayout
				data={ROWS}
				enabled
				height={64}
				fitMainContent={fit()}
				brushStrip={(layout) => (
					<LineChart
						animationDuration={0}
						data={ROWS}
						status="ready"
						lines={[{ animate: false, dataKey: 'users' }]}
						brush={{
							get initialSelection() {
								return layout.brushSelection
							},
							onSelectionChange: layout.onBrushSelectionChange,
						}}
					/>
				)}
			>
				{(layout) => (
					<LineChart
						animationDuration={0}
						data={ROWS}
						xDomain={layout.xDomain}
						xDomainSlotCount={layout.xDomainSlotCount}
						lines={[{ animate: false, dataKey: 'users' }]}
						ariaLabel="Brushed users"
					/>
				)}
			</ChartBrushLayout>
			<ChartLegend
				items={LEGEND_ITEMS}
				hoveredIndex={hovered()}
				onHover={setHovered}
				showProgress={!fit()}
				showPercentage={!fit()}
				title={fit() ? undefined : heading()}
			/>
			<ProfitLossLine
				data={PNL_ROWS}
				aspectRatio={fit() ? ratio() : '2 / 1'}
				line={{ dataKey: 'delta' }}
				ariaLabel="Profit and loss"
			/>
			<button
				type="button"
				onClick={() => {
					setFit(true)
					setHovered(0)
				}}
			>
				Toggle aux charts
			</button>
		</section>
	)
}
