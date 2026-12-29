import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Loading from './examples/loading'
import loading from './examples/loading.tsx?code'
import Separators from './examples/separators'
import separators from './examples/separators.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: "One column per week, one cell per day, Sunday first. A cell's `count` picks its level: 0 is empty, 1 to 3 their own levels, 4 and up the top one. `HeatmapLegend` draws the Less/More scale; inside one `HeatmapInteractionProvider` and `HeatmapInteractionBoundary`, hovering a legend level highlights its cells and hovering a cell highlights its level.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Separators and level styles',
			text: '`separator` splits the columns into groups (here quarters) with optional labels. `levelStyles` sets each level\'s fill, a color or a pattern; the legend takes the same styles, as a gradient bar with `variant="gradient"`.',
			example: { Component: Separators, code: separators },
		},
		{
			title: 'Loading',
			text: '`status="loading"` shimmers skeleton cells in a wave; `"ready"` fades the real cells in. `HeatmapChartLoading` is the same skeleton on its own.',
			example: { Component: Loading, code: loading },
		},
	],
	design: `- \`layout="fluid"\` sizes square cells to the width and lets the height hug the grid, as on a contribution calendar; cells sit 2px apart.
- Levels use \`--chart-scale-01\` to \`--chart-scale-05\`, so the scale follows the theme.
- Cells enter in a diagonal wave (\`enterStaggerScale\`); hover scales the active cell (\`activeScale\`) and fades the others (\`inactiveOpacity\`).`,
	api: [
		{
			name: 'HeatmapChart',
			props: [
				{
					name: 'data',
					type: 'HeatmapColumn[]',
					description:
						'`{ bin, bins: [{ bin, date, count }] }` per column, Sunday-first days.',
				},
				{
					name: 'layout, binSize, gap',
					type: "'fluid' | 'fill', number, number",
					default: "'fluid', 0, 2",
					description:
						'Square cells sized to the width, or cells filling the parent; a fixed cell size; the gap.',
				},
				{
					name: 'levelColors, levelStyles, colorScale',
					type: 'arrays, (count) => string',
					description:
						'The five level fills, as colors or styles with patterns, or your own scale.',
				},
				{
					name: 'cells',
					type: 'HeatmapCellsProps | boolean',
					description:
						'`cornerRadius`, `activeScale`, `inactiveOpacity`, `inactiveScale`, `interactive`…',
				},
				{
					name: 'xAxis, yAxis, tooltip, separator',
					type: 'object | boolean',
					description:
						'Month labels, weekday labels, the tooltip, and column group separators.',
				},
				{
					name: 'weekStartDay',
					type: '0–6',
					default: '0',
					description:
						'The first row; rotates the rows without reshaping your data.',
				},
				{
					name: 'status, loadingLabel',
					type: "'loading' | 'ready', string",
					description: 'The skeleton cells and an optional label.',
				},
				{
					name: 'xDomain',
					type: '[Date, Date]',
					description: 'Draw only the columns that overlap this range.',
				},
				{
					name: 'animate, enterStaggerScale',
					type: 'boolean, number',
					default: 'true, 1',
					description: 'The entrance wave and the loading shimmer.',
				},
			],
		},
		{
			name: 'HeatmapLegend',
			props: [
				{
					name: 'variant',
					type: "'cells' | 'gradient'",
					description: 'Level squares, or one gradient bar.',
				},
				{
					name: 'levelStyles, inactiveOpacity, inactiveScale',
					type: 'as on the chart',
					description: 'Match the chart so the two highlight alike.',
				},
			],
		},
	],
}

export default page
