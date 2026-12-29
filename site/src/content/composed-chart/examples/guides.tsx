import { ComposedChart } from '@celados/glaze/composed-chart'

import '@celados/glaze/chart.css'

export default function ComposedChartGuides() {
	return (
		<ComposedChart
			data={data}
			lines={[{ dataKey: 'value', strokeWidth: 2 }]}
			bars={[{ dataKey: 'low', fill: 'var(--chart-3)' }]}
			maxBarSize={24}
			bands={[
				{
					lowerKey: 'low',
					upperKey: 'high',
					fill: 'var(--chart-1)',
					fillOpacity: 0.16,
					label: 'Forecast range',
				},
			]}
			weekends={[{ utc: true, fillType: 'pattern' }]}
			deadlines={[
				{
					date: Date.UTC(2026, 9, 13),
					label: 'Release',
					color: 'oklch(0.64 0.2 25)',
				},
			]}
			trendLines={[
				{ dataKey: 'value', strokeStyle: 'gradient', fadeEdges: true },
			]}
			xAxis
			tooltip={{ showDatePill: false }}
			ariaLabel="Release progress"
		/>
	)
}

const data = [23, 33, 27, 39, 48, 43, 54, 61].map((value, i) => ({
	date: Date.UTC(2026, 9, 8 + i),
	value,
	low: value - 9,
	high: value + 12,
}))
