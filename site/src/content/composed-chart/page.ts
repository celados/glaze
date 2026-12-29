import type { DocPageData } from '../types'

import { BKLIT, timeSeriesProps } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Guides from './examples/guides'
import guides from './examples/guides.tsx?code'
import Stacked from './examples/stacked'
import stacked from './examples/stacked.tsx?code'

const page: DocPageData = {
	intro: `${BKLIT} The guides (bands, weekends, deadlines, trend lines) come from [Effect UI](https://github.com/Poggen/fluid-effect-ui) (MIT).`,
	sections: [
		{
			title: 'Basic',
			text: 'Areas, bars and lines share one x axis and one y scale. They paint as areas, then bars, then lines (`seriesOrder` changes it); `maxBarSize` keeps the bars narrow on a wide chart.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Stacked, with a legend',
			text: '`stacked` stacks the bar series; the line stays on the shared scale. A `ChartLegend` row dims every other series through `legendHover`, in `seriesOrder`.',
			example: { Component: Stacked, code: stacked },
		},
		{
			title: 'Guides',
			text: "Every cartesian chart takes Effect UI's guides: `bands` shades the range between two columns, `weekends` marks Saturdays and Sundays, `deadlines` draws a dated rule with a label, `trendLines` fits a least-squares line. Hover a band or a deadline for its label.",
			example: { Component: Guides, code: guides },
		},
	],
	design: `- One shared y scale for every series kind, so bars and lines read against the same ticks.
- The entrance reveals each kind as its own chart would: areas and lines draw in, bars grow from the baseline.
- Guides sit behind the series except the deadline rule; a pattern fill (\`fillType: "pattern"\`) keeps weekends legible under bars.`,
	api: [
		{
			name: 'ComposedChart',
			props: [
				{
					name: 'areas, bars, lines',
					type: 'AreaConfig[], SeriesBarProps[], LineConfig[]',
					description: 'The series of each kind.',
				},
				{
					name: 'seriesOrder',
					type: 'readonly string[]',
					description:
						'Paint, tooltip and legend order of the `dataKey`s. Defaults to areas, bars, lines.',
				},
				{
					name: 'stacked, stackGap',
					type: 'boolean, number',
					default: 'false, 0',
					description: 'Stack the bar segments instead of grouping them.',
				},
				{
					name: 'barSize, maxBarSize, barGap',
					type: 'number',
					description:
						'Bar width target and cap, and the gap between grouped bars (4).',
				},
				...timeSeriesProps.filter((p) => p.name !== 'status'),
			],
		},
	],
}

export default page
