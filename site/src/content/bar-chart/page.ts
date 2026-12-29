import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Depth from './examples/depth'
import depth from './examples/depth.tsx?code'
import Layout from './examples/layout'
import layout from './examples/layout.tsx?code'
import Squares from './examples/squares'
import squares from './examples/squares.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'Categories come from `xDataKey`; each entry of `bars` is one series, grouped side by side. `lineCap: "round"` rounds the bar ends.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Stacked and horizontal',
			text: '`stacked` stacks the series in order, `stackGap` spaces the segments. `orientation="horizontal"` lays the bars along the x axis; the category axis is then `yAxis`, and the grid runs `vertical`.',
			example: { Component: Layout, code: layout },
		},
		{
			title: 'Stacked squares',
			text: '`barSquares` builds each bar from squares, optionally along a gradient; `columnTrack` draws the faint empty column behind them.',
			example: { Component: Squares, code: squares },
		},
		{
			title: '3D depth',
			text: '`depth` gives the bars side faces, a lid, a glass front and a ground shadow; `pulse` runs a wave up the bar at `activeIndex`.',
			example: { Component: Depth, code: depth },
		},
	],
	design: `- Bars grow from the baseline on entrance, staggered across categories; a data change animates them to their new height.
- Hover lights the whole category column with a rule, a dot on each bar and a category pill, and dims the other columns.
- \`status="loading"\` (and \`BarChartLoading\`) shows shimmering skeleton bars, revealed in place when the data is ready.`,
	api: [
		{
			name: 'BarChart',
			props: [
				{
					name: 'data, xDataKey',
					type: 'rows, string',
					description:
						'One row per category; `xDataKey` names its label column.',
				},
				{
					name: 'bars',
					type: 'readonly BarProps[]',
					description:
						'Standard series: `dataKey`, `fill`, `lineCap`, `radius`, gradients…',
				},
				{
					name: 'barSquares, columnTrack',
					type: 'BarSquaresProps[], object | boolean',
					description:
						'Series built from squares, and the empty track behind each column.',
				},
				{
					name: 'depth',
					type: 'BarDepthProps',
					description:
						'The 3D effect: `back`, `front`, `groundShadow`, `pulse`.',
				},
				{
					name: 'orientation',
					type: "'vertical' | 'horizontal'",
					default: "'vertical'",
					description: 'Which way the bars run.',
				},
				{
					name: 'stacked, stackGap, barGap',
					type: 'boolean, number, number',
					description:
						'Stack instead of group, the gap between stacked segments, the gap between grouped bars.',
				},
				{
					name: 'grid, xAxis, yAxis, tooltip',
					type: 'object | boolean',
					description:
						'The layers, `true` for the defaults. In horizontal bars `yAxis` is the category axis.',
				},
				{
					name: 'status',
					type: "'loading' | 'ready'",
					default: "'ready'",
					description: 'Skeleton bars while loading.',
				},
				{
					name: 'legendHover',
					type: 'number | null',
					description: 'Series index a `ChartLegend` hovers; the others dim.',
				},
				{
					name: 'weekends, deadlines, trendLines',
					type: 'arrays',
					description:
						"Effect UI's guides, read from a date column (`dateKey`).",
				},
				{
					name: 'aspectRatio, ariaLabel',
					type: 'string',
					default: "'2 / 1'",
					description: 'Shape and accessible name.',
				},
			],
		},
		{
			name: 'BarChartLoading',
			description:
				'`@celados/glaze/bar-chart-loading`: the skeleton bars before the chart mounts.',
			props: [
				{
					name: 'aspectRatio',
					type: 'string',
					default: "'2 / 1'",
					description: "The placeholder's shape.",
				},
			],
		},
	],
}

export default page
