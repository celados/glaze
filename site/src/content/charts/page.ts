import type { DocPageData } from '../types'

import Overview from './examples/overview'
import overview from './examples/overview.tsx?code'

const page: DocPageData = {
	intro: `Glaze's charts are not Fluid Functionalism's. Most of them are
[bklit-ui](https://github.com/bklit/bklit-ui)'s charts (MIT © uixmat), through the
TanStack Charts migration [bklit-tanstack-charts](https://github.com/toomingos/bklit-tanstack-charts-migration);
the sparkline, radial chart, stat flow, profit/loss line and the cartesian guides come from
[Effect UI](https://github.com/Poggen/fluid-effect-ui) (MIT). Each page says which.

They draw on the optional peer \`@tanstack/charts\`; the pie, ring and gauge charts and
\`StatFlow\` also need \`number-flow\`. Import \`@celados/glaze/chart.css\` once, beside
\`reset.css\`: it holds the look every chart shares.`,
	sections: [
		{
			title: 'One component, data props',
			text: `A chart is one component. Its series and layers are props: an array per
series kind (\`areas\`, \`lines\`, \`bars\`), and \`grid\`, \`xAxis\`, \`yAxis\`, \`tooltip\`,
each \`true\` for the defaults or an object of options. Rows are plain objects; each series
reads its \`dataKey\` column, and a time-series chart reads its x value from \`date\`
(\`xDataKey\`). Hover or focus the chart and use the arrow keys to move the crosshair.`,
			example: { Component: Overview, code: overview },
		},
		{
			title: 'Colors',
			text: `Charts read \`--chart-*\` custom properties that Glaze's theme sets on each
chart's root, so they follow the mode, brand and gray of the region they sit in. Pass them
as colors: \`var(--chart-1)\` to \`var(--chart-5)\` for series, \`var(--chart-line-primary)\` and
\`var(--chart-line-secondary)\` for the two lines of a time series, \`var(--chart-scale-01)\` to
\`var(--chart-scale-05)\` for sequential levels (heatmap, choropleth), \`var(--chart-grid)\`
for rules. Any CSS color works too.`,
		},
		{
			title: 'Tooltip',
			text: `\`tooltip\` adds the crosshair, the dots on each series, the date pill and the
floating panel; on polar charts the hovered item's value shows in the centre instead. The
pointer and the arrow keys drive it alike, and the chart reports it through
\`onFocusChange\` or \`onHoverChange\`.`,
		},
		{
			title: 'Legend',
			text: `[\`ChartLegend\`](/docs/line-chart#legend) lists series with a marker, label and
value (and an optional progress bar). Share its hovered row with a chart's \`legendHover\`
and every other series dims.`,
		},
		{
			title: 'Loading',
			text: `Set \`status="loading"\` on an area, line, bar or heatmap chart: it draws a
skeleton (a pulse or a sweep, \`loadingStyle\` on the series) over a shimmering grid and
reveals the data on the same instance when \`status\` turns \`"ready"\`. Before the chart
can mount at all, \`AreaChartLoading\`, \`LineChartLoading\`, \`BarChartLoading\` and
\`HeatmapChartLoading\` are the same skeletons on their own.`,
		},
		{
			title: 'Brush',
			text: `[\`ChartBrushLayout\`](/docs/line-chart#brush) stacks a main chart over a brush
strip: the strip is a chart with \`brush\`, its range window zooms the main chart through
\`xDomain\`.`,
		},
		{
			title: 'Custom overlays',
			text: `When a chart needs something its props do not draw (a target rule, a header
that reads the hovered point), compose the family's shell from
\`@celados/glaze/charts/<family>\` (\`TimeSeriesShell\`, \`BarShell\`, \`PieShell\`…) with its
table and an \`overlay\` function. The overlay receives the chart's live state (scales,
inner size, hovered row) and draws into the plot through \`PlotOverlay\` from
\`@celados/glaze/charts/kit\`.`,
		},
		{
			title: 'The charts',
			text: `Time series: [Area](/docs/area-chart), [Line](/docs/line-chart),
[Composed](/docs/composed-chart), [Scatter](/docs/scatter-chart),
[Candlestick](/docs/candlestick-chart), [Live line](/docs/live-line-chart),
[Profit/loss line](/docs/profit-loss-line).

Categories and parts of a whole: [Bar](/docs/bar-chart), [Pie](/docs/pie-chart),
[Ring](/docs/ring-chart), [Radar](/docs/radar-chart), [Gauge](/docs/gauge-chart),
[Funnel](/docs/funnel-chart), [Radial](/docs/radial-chart).

Flows, hierarchies and maps: [Sankey](/docs/sankey-chart), [Sunburst](/docs/sunburst-chart),
[Heatmap](/docs/heatmap-chart), [Choropleth](/docs/choropleth-chart).

Inline figures: [Sparkline](/docs/sparkline-chart), [Stat flow](/docs/stat-flow).`,
		},
	],
}

export default page
