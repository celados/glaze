import type { DocPageData } from '../types'

import { BKLIT, hoverProps } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Legend from './examples/legend'
import legend from './examples/legend.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: "`metrics` are the spokes, clockwise from 12 o'clock; each item of `data` holds one value per metric `key`, on a 0 to 100 scale. `areas` lists the series to draw by `index`; `grid`, `axis` and `labels` draw the web, the spokes and the metric names.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Controlled hover',
			text: '`hoveredIndex` and `onHoverChange` share the hovered series, here with a `ChartLegend`: hovering either one brings its polygon forward and fades the rest. Without `size` the chart fills its parent.',
			example: { Component: Legend, code: legend },
		},
	],
	design: `- The entrance builds the web ring by ring, then the labels, then each series growing out from the centre (1100ms in total, \`enterDurationMs\`).
- Hover fills the active polygon more strongly and fades the others; with \`labels.interactive\` a metric label highlights its spoke.
- The grid has five levels by default, each marking a fifth of the 0 to 100 scale.`,
	api: [
		{
			name: 'RadarChart',
			props: [
				{
					name: 'data',
					type: 'readonly RadarData[]',
					description:
						'`{ label, color, values }` per series; `values` is keyed by metric `key`.',
				},
				{
					name: 'metrics',
					type: 'readonly RadarMetric[]',
					description: "`{ key, label }` per spoke, clockwise from 12 o'clock.",
				},
				{
					name: 'areas',
					type: 'readonly RadarAreaProps[]',
					description: 'The series to draw as filled polygons, by `index`.',
				},
				{
					name: 'grid, axis, labels',
					type: 'object | boolean',
					description: 'The rings, the spokes and the metric names.',
				},
				{
					name: 'levels',
					type: 'number',
					default: '5',
					description: 'Grid rings on the 0 to 100 scale.',
				},
				{
					name: 'size',
					type: 'number',
					description:
						'Width and height in px; omitted, it fills the parent, square.',
				},
				...hoverProps('series'),
				{
					name: 'animate, enterDurationMs, staggerScale',
					type: 'boolean, number, number',
					default: 'true, 1100, 1',
					description: 'The entrance and its pacing.',
				},
				{
					name: 'ariaLabel',
					type: 'string',
					default: "'Radar chart'",
					description: 'Accessible name.',
				},
			],
		},
	],
}

export default page
