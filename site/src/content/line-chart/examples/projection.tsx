import { LineChart } from '@celados/glaze/line-chart'
import { buildProjectionPath } from '@celados/glaze/projection-path'

import '@celados/glaze/chart.css'

export default function LineChartProjection() {
	const forecast = (mode: 'target' | 'auto') =>
		buildProjectionPath({
			sourceData: data,
			seriesKey: 'users',
			mode,
			...(mode === 'target'
				? { endValue: 3200 }
				: { autoMethod: 'linearRegression' as const }),
			pathDensity: 'endpoints',
			horizonPoints: 6,
		})
	const path = (points: ReturnType<typeof forecast>) => ({
		data: points,
		curveKind: 'bezier' as const,
		stroke: 'var(--chart-3)',
		strokeStyle: 'gradient' as const,
		gradientStart: 'var(--chart-3)',
		gradientEnd: 'var(--chart-5)',
		strokeDasharray: '1,4',
		strokeWidth: 2,
		showEndMarker: true,
	})
	return (
		<LineChart
			data={data}
			lines={[{ dataKey: 'users', stroke: 'var(--chart-line-primary)' }]}
			terminalMarkers={[
				{ dataKey: 'users', ringGap: 6, stroke: 'var(--chart-1)' },
			]}
			projectionLines={[path(forecast('target')), path(forecast('auto'))]}
			grid={{ horizontal: true }}
			xAxis
			tooltip
			ariaLabel="Users with forecasts"
		/>
	)
}

const users = [
	1200, 1350, 1100, 1450, 1380, 1520, 1600, 1480, 1550, 1420, 1680, 1750, 1620,
	1580, 1720, 1850, 1780, 1650, 1920, 1880, 1750, 1980, 2050, 1920, 2100, 2180,
	2050, 2250, 2320, 2400,
]
const sessions = users.map((value, i) => Math.round(value * 1.5 + (i % 4) * 60))
const data = users.map((value, i) => ({
	date: new Date(Date.UTC(2026, 10, i + 1)),
	users: value,
	sessions: sessions[i],
}))
