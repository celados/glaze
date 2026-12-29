import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { FunnelChart } from '../../../src/components/funnel-chart'
import {
	HeatmapChart,
	HeatmapChartLoading,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
} from '../../../src/components/heatmap-chart'

const render = (component: (props: never) => unknown, props: object) =>
	renderToString(() => createComponent(component as never, props as never))

const stages = [
	{ label: 'Visitors', value: 12400, displayValue: '12.4k' },
	{ label: 'Leads', value: 6800, displayValue: '6.8k' },
	{ label: 'Closed', value: 620, displayValue: '620' },
]

const columns = [
	{
		bin: 0,
		bins: Array.from({ length: 7 }, (_, day) => ({
			bin: day,
			count: day % 5,
			date: new Date(2026, 0, 4 + day),
		})),
	},
]

test('a funnel server-renders its stages, labels and gradient', () => {
	const html = render(FunnelChart, { data: stages, layers: 3 })
	expect(html).toContain('data-gc-chart="funnel"')
	expect(html).toContain('Visitors')
	expect(html).toContain('12.4k')

	const empty = render(FunnelChart, { data: [] })
	expect(empty).toBe('')
})

test('a heatmap renders its shell, loading placeholder and legend on the server', () => {
	const chart = render(HeatmapChart, {
		data: columns,
		xAxis: true,
		yAxis: true,
		tooltip: true,
	})
	expect(chart).toContain('data-gc-chart="heatmap"')

	const loading = render(HeatmapChartLoading, { data: columns })
	expect(loading).toContain('data-gc-chart="heatmap"')

	const legend = renderToString(() => (
		<HeatmapInteractionProvider>
			<HeatmapInteractionBoundary>
				<HeatmapLegend />
			</HeatmapInteractionBoundary>
		</HeatmapInteractionProvider>
	))
	expect(legend).toContain('ts-gc-heatmap-legend')
	expect(legend).toContain('Less')
	expect(legend).toContain('More')
})
