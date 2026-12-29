import {
	HeatmapChart,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
} from '@celados/glaze/heatmap-chart'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function HeatmapChartBasic() {
	return (
		<div {...stylex.props(s.stack)}>
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<HeatmapChart
						data={data}
						cells={{ activeScale: 1.15, inactiveOpacity: 0.3 }}
						tooltip
						xAxis
						yAxis
						ariaLabel="Activity"
					/>
					<HeatmapLegend inactiveOpacity={0.3} />
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</div>
	)
}

const s = stylex.create({
	stack: { width: '100%' },
})

// 26 weeks of activity, Sunday-first columns.
const data = Array.from({ length: 26 }, (_, week) => ({
	bin: week,
	bins: Array.from({ length: 7 }, (_, day) => ({
		bin: day,
		date: new Date(Date.UTC(2026, 0, 4 + week * 7 + day, 12)),
		count: Math.max(
			0,
			Math.round(
				2 + 2.5 * Math.sin(week * 0.9 + day * 1.7) + ((week * day) % 3) - 1,
			),
		),
	})),
}))
