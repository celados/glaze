import {
	HEATMAP_DEFAULT_LEVEL_STYLES,
	HeatmapChart,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	HeatmapLegend,
	type HeatmapLevelStyles,
} from '@celados/glaze/heatmap-chart'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function HeatmapChartSeparators() {
	return (
		<div {...stylex.props(s.stack)}>
			<HeatmapInteractionProvider>
				<HeatmapInteractionBoundary>
					<HeatmapChart
						data={data}
						levelStyles={levelStyles}
						separator={{ groupBy: 'quarter', showLabels: true, spacing: 12 }}
						cells={{ inactiveOpacity: 1, inactiveScale: 1 }}
						tooltip={{ instant: true }}
						xAxis
						yAxis={{ labelFormat: 'initial', tickFilter: 'all' }}
						ariaLabel="Activity"
					/>
					<HeatmapLegend
						levelStyles={levelStyles}
						variant="gradient"
						inactiveOpacity={1}
						inactiveScale={1}
					/>
				</HeatmapInteractionBoundary>
			</HeatmapInteractionProvider>
		</div>
	)
}

// Level 2 as a diagonal pattern; the others keep the default fills.
const levelStyles: HeatmapLevelStyles = [
	HEATMAP_DEFAULT_LEVEL_STYLES[0],
	HEATMAP_DEFAULT_LEVEL_STYLES[1],
	{
		...HEATMAP_DEFAULT_LEVEL_STYLES[2],
		fillMode: 'pattern',
		pattern: 'diagonal',
	},
	HEATMAP_DEFAULT_LEVEL_STYLES[3],
	HEATMAP_DEFAULT_LEVEL_STYLES[4],
]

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
